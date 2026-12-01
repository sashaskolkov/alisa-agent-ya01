"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {ChevronRight,Mic,Plus,Square,Trash2} from "lucide-react";
import type {Profile,Recent,Turn} from "../lib/guest-types";
import {guestFetch} from "./guest-api";
import {Phone} from "./phone";
import {Modes,Surfaces,suggestions,type Mode,type Panel} from "./surfaces";
import {useDictation} from "./dictation";

type Access={status:"trial"|"expired"|"plus";until:number|null};
function address(profile:Profile,task:string|null){
  const u=new URL(location.href);
  u.searchParams.set("entry","qr");u.searchParams.set("profile",profile);
  if(task)u.searchParams.set("task",task);else u.searchParams.delete("task");
  history.replaceState(null,"",u);
}
function timeLabel(seconds:number){return Math.floor(seconds/60).toString().padStart(2,"0")+":"+(seconds%60).toString().padStart(2,"0");}

export default function Guide({initialProfile,initialTask,apiBase=""}:{initialProfile:Profile;initialTask:string|null;apiBase?:string}){
  const [profile,setProfile]=useState(initialProfile);
  const [task,setTask]=useState(initialTask);
  const taskRef=useRef<string|null>(initialTask);
  const [access,setAccess]=useState<Access|null>(null);
  const [recent,setRecent]=useState<Recent[]>([]);
  const [turns,setTurns]=useState<Turn[]>([]);
  const [mode,setMode]=useState<Mode>("agent");
  const [panel,setPanel]=useState<Panel>(null);
  const open=useCallback((p:Panel)=>setPanel(p),[]);
  const [light,setLight]=useState(false);
  const [text,setText]=useState("");
  const [pending,setPending]=useState("");
  const [retry,setRetry]=useState<{input:string;token:string}|null>(null);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [loadError,setLoadError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const generation=useRef(0);
  const busy=useRef(false);
  const bottom=useRef<HTMLDivElement>(null);
  const inputRef=useRef<HTMLTextAreaElement>(null);
  const voice=useDictation(setNotice);
  const [keyboardHeight,setKeyboardHeight]=useState<number|null>(null);
  useEffect(()=>{
    try{setLight(localStorage.getItem("alice.appearance")==="light");}catch{}
    const v=window.visualViewport;
    function resize(){
      setKeyboardHeight(v && v.scale === 1 && v.height < window.innerHeight - 100 ? Math.round(v.height) : null);
    }
    resize(); v?.addEventListener("resize",resize);return ()=>v?.removeEventListener("resize",resize);
  },[]);
  useEffect(()=>{
    if(!notice)return;
    const timer=setTimeout(()=>setNotice(""),6000);return ()=>clearTimeout(timer);
  },[notice]);
  useEffect(()=>{
    const c=new AbortController();
    setAccess(null);setTurns([]);setLoadError(false);
    const params=new URLSearchParams({profile});if(task)params.set("task",task);
    guestFetch(apiBase,"/api/visit?"+params,{cache:"no-store",signal:c.signal}).then(async r=>{
      if(r.status===401)throw Error("session");
      if(!r.ok)throw Error();
      const data=await r.json() as {access:Access;turns:Turn[];recent:Recent[]};
      if(!c.signal.aborted){setAccess(data.access);setTurns(data.turns);setRecent(data.recent);}
    }).catch(()=>{if(!c.signal.aborted)setLoadError(true);});
    return ()=>c.abort();
  },[profile,task,attempt,apiBase]);
  useEffect(()=>{bottom.current?.scrollIntoView({block:"nearest"});},[turns,pending,error,keyboardHeight]);
  function toggleTheme(){
    const next=!light;setLight(next);try{localStorage.setItem("alice.appearance",next?"light":"dark");}catch{}
  }
  function navigate(p:Profile,id:string|null){
    generation.current++;busy.current=false;voice.cancel();setPending("");setText("");setError("");setRetry(null);setNotice("");setPanel(null);setTurns([]);
    setAccess(null);if(p!==profile)setRecent([]);
    taskRef.current=id;address(p,id);setTask(id);setProfile(p);setAttempt(i=>i+1);
  }
  async function send(raw:string,token:string=crypto.randomUUID()){
    const input=raw.trim();
    if(!input||input.length>1200||!access||access.status==="expired"||busy.current)return;
    const gen=generation.current;
    const id=taskRef.current||crypto.randomUUID();taskRef.current=id;
    busy.current=true;setText("");setNotice("");setRetry(null);setError("");setPending(input);
    inputRef.current?.blur();
    try{
      const r=await guestFetch(apiBase,"/api/ask",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({profile,question:input,token,task:id})});
      if(gen!==generation.current)return;
      if(r.status===401)throw Error("session");
      if(r.status===429){setNotice("На сегодня вопросы закончились. Можно снова спросить после полуночи по Москве.");setText(input);return;}
      if(r.status===403){setAccess({...access,status:"expired"});return;}
      if(!r.ok)throw Error();
      const result=await r.json() as {text:string};if(gen!==generation.current)return;
      address(profile,id);
      setTurns(items=>[...items,{token,question:input,answer:result}]);
      setRecent(items=>[{task:id,title:items.find(x=>x.task===id)?.title||input},...items.filter(x=>x.task!==id)].slice(0,25));
    }catch{if(gen===generation.current){setError("Не получилось ответить. Попробуем ещё раз?");setRetry({input,token});}}
    finally{if(gen===generation.current){setPending("");busy.current=false;}}
  }
  function startVoice(){
    if(!access||access.status==="expired"||busy.current)return;
    setNotice("");voice.start();
  }
  const chatting=Boolean(turns.length||pending||retry);
  const voiceOn=voice.phase!=="off";
  function sendVoice(){
    voice.finish(value=>{
      const spoken=[text.trim(),value.trim()].filter(Boolean).join(" ");
      if(!spoken){setNotice("Не расслышала вопрос. Попробуйте ещё раз.");return;}
      if(spoken.length>1200){setText(spoken.slice(0,1200));setNotice("Сократите вопрос перед отправкой.");return;}
      void send(spoken);
    });
  }
  const status=access?.status==="plus"?"Алиса Плюс активна":access?.status==="expired"?"Пробный доступ закончился":access?.until?"Алиса Плюс до "+new Date(access.until).toLocaleDateString("ru-RU",{day:"numeric",month:"long",timeZone:"Europe/Moscow"}):"Проверяю подписку…";
  const disabled=!access||access.status==="expired"||!!pending;
  const heading="С чего начнём прогулку?";
  return <Phone viewportHeight={keyboardHeight} light={light} recording={voice.phase==="listening"}>
    <div className="app-content" inert={panel?true:undefined}>
      <header className="top"><button className="icon-btn" aria-label="Открыть меню" onClick={()=>open("menu")}><span className="burger"/></button>
        <Modes mode={mode} select={setMode}/><button className="icon-btn plugin-icon" aria-label="Открыть плагины" onClick={()=>open("plugins")}><i aria-hidden="true" className="asset-icon plug"/></button></header>
      <section className={"feed"+(chatting?" has-chat":"")} aria-label="Разговор с Алисой">
        {loadError?<div className="welcome"><h1>Не удалось открыть чат</h1><button className="chip" onClick={()=>setAttempt(i=>i+1)}>Попробовать ещё раз</button></div>:
        access?.status==="expired"?<div className="welcome"><h1>Пробный доступ закончился</h1><button className="chip" onClick={()=>open("profile")}>Открыть профиль</button></div>:
        !chatting?<div className="welcome"><p className="welcome-greeting">Добро пожаловать в Яндекс 01!</p><h1>{heading}</h1><div className="chips">{suggestions.map(s=><button type="button" className="chip" key={s.title} disabled={disabled} onClick={()=>send(s.question)}>{s.title}</button>)}</div></div>:
        <div className="messages" role="log" aria-live="polite">
          {turns.map(t=><article key={t.token}><p className="user-bubble">{t.question}</p><div className="alice-name"><img src="./alice.svg" alt=""/>Алиса</div><p className="answer">{t.answer.text}</p></article>)}
          {(pending||retry)&&<p className="user-bubble">{pending||retry?.input}</p>}
          {pending&&<div className="thinking" role="status" aria-label="Алиса думает"><i/><i/><i/></div>}
          {error&&<p className="feedback">{error} <button onClick={()=>retry&&send(retry.input,retry.token)}>Повторить</button></p>}
          <div ref={bottom}/>
        </div>}
      </section>
      <button className="side-tab" aria-label="Сменить оформление" onClick={toggleTheme}><i aria-hidden="true" className="asset-icon sun"/></button>
      {access?.status!=="expired"&&<footer>
        {notice&&<div role="status" className="toast">{notice}</div>}
        {voiceOn?<div className="composer voice">
          <div className="voice-caption" aria-live="polite">{voice.phase==="starting"?"Включаю микрофон…":voice.phase==="paused"?(voice.transcript||"Запись остановлена"):"Внимательно вас слушаю"}</div>
          <div className="control-row"><button aria-label="Отменить диктовку" className="round" onClick={voice.cancel}><Trash2/></button>
          <div className={"wave "+(voice.phase==="listening"?"moving":"")} aria-hidden="true">{Array.from({length:34},(_,i)=><i key={i} style={{height:(4+Math.round(13*Math.sin(Math.PI*i/33)))+"px",animationDelay:(i%7)*-.12+"s"}}/>)}</div><span className="timer">{timeLabel(voice.seconds)}</span>
          {voice.phase!=="paused"&&<button className="round" aria-label="Остановить запись" onClick={()=>voice.finish()}><Square size={13} fill="currentColor"/></button>}<button className="round send ready" aria-label="Отправить голосовой вопрос" onClick={sendVoice}><ChevronRight/></button></div>
        </div>:<form className="composer" onSubmit={e=>{e.preventDefault();void send(text);}}>
          <textarea aria-label="Вопрос Алисе" ref={inputRef} rows={1} placeholder="Спросить Алису" value={text} maxLength={1200} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(text);}}}/>
          <div className="control-row"><button type="button" className="round" aria-label="Быстрые действия" onClick={()=>open("actions")}><Plus/></button><button type="button" className="round" aria-label="Плагины" onClick={()=>open("plugins")}><span className="four"><i/><i/><i/><i/></span></button>
          <span className="spacer"/><button type="button" className="round" aria-label="Надиктовать вопрос" disabled={disabled} onClick={startVoice}><Mic/></button><button type="submit" className="round send" aria-label="Отправить" disabled={disabled||!text.trim()}><ChevronRight/></button></div>
        </form>}
        <p className="footnote">Демонстрационный прототип «Алиса в Яндекс 01».<span>Нейросеть может ошибаться.</span></p>
      </footer>}
    </div>
    {panel&&<Surfaces panel={panel} open={open} mode={mode} setMode={setMode} status={status} profile={profile} chooseProfile={p=>navigate(p,null)} recent={recent} startTask={()=>navigate(profile,null)} pickTask={id=>navigate(profile,id)} suggest={q=>{open(null);void send(q);}} light={light} toggleTheme={toggleTheme}/>}
  </Phone>;
}
