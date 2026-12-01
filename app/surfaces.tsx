"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {Check,ChevronRight,Layers2,MessageCirclePlus,Settings,SunMoon,X} from "lucide-react";
import type {Profile,Recent} from "../lib/guest-types";

export type Panel="menu"|"plugins"|"scheduled"|"profile"|"actions"|"pin"|null;
export type Mode="chat"|"agent";
export const suggestions=[
 {title:"Что посмотреть в первую очередь?",question:"Что стоит посмотреть в Яндекс 01 в первый раз?"},
 {title:"У меня есть 40 минут",question:"Посоветуй, чем заняться за 40 минут?"},
 {title:"Куда пойти за кофе?",question:"Где выпить кофе в Яндекс 01?"}
];
export function Modes({mode,select}:{mode:Mode;select:(m:Mode)=>void}) {
  return <div className="modes" aria-label="Режим Алисы"><button type="button" aria-pressed={mode==="chat"} onClick={()=>select("chat")}>Чат</button>
    <button type="button" aria-pressed={mode==="agent"} onClick={()=>select("agent")}><span className="bolt">⚡</span> Действуй!</button></div>;
}
const plugins=[
 ["calendar","Яндекс Календарь"],["disk","Яндекс Диск"],["phone","Телефон"],["browser","Браузер"],["home","Дом с Алисой"],
 ["kinopoisk","Кинопоиск"],["stores","Магазины"],["weather","Погода"],["flowers","Цветы"],["music","Яндекс Музыка"]
];
function PluginList(){
  const [disabled,setDisabled]=useState<string[]>([]);
  useEffect(()=>{try{const p=JSON.parse(localStorage.getItem("alice.plugin-switches")||"[]");if(Array.isArray(p))setDisabled(p);}catch{}},[]);
  function toggle(id:string){
    const changed=disabled.includes(id)?disabled.filter(x=>x!==id):[...disabled,id];
    setDisabled(changed);try{localStorage.setItem("alice.plugin-switches",JSON.stringify(changed));}catch{}
  }
  return <><h2 className="plugin-label"><span className="plugin-gear"><Settings/></span>Настроить плагины</h2>
  {plugins.map(([id,label])=><button type="button" role="switch" aria-checked={!disabled.includes(id)} aria-label={label} key={id} className="plugin" onClick={()=>toggle(id)}>
    <img src={"./appearance/"+id+".png"} alt=""/><span>{label}</span><i className="toggle"><i/></i></button>)}</>;
}
const profileLabels:Record<Profile,string>={guest:"Без подписки · триал на 10 дней",plus:"С активной подпиской",expired:"Триал закончился"};

type Props={
  panel:Exclude<Panel,null>;open:(panel:Panel)=>void;mode:Mode;setMode:(mode:Mode)=>void;status:string;profile:Profile;
  chooseProfile:(p:Profile)=>void;recent:Recent[];startTask:()=>void;pickTask:(id:string)=>void;
  suggest:(question:string)=>void;light:boolean;toggleTheme:()=>void;
};
export function Surfaces(p:Props){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    const el=ref.current;el?.focus({preventScroll:true});
    function key(e:KeyboardEvent){
      if(e.key==="Escape"){e.preventDefault();p.open(null);}
      if(e.key!=="Tab"||!el)return;
      const items=Array.from(el.querySelectorAll<HTMLButtonElement>("button:not([disabled])"));
      const first=items[0],last=items.at(-1);
      if(e.shiftKey && (document.activeElement===first||document.activeElement===el)){e.preventDefault();last?.focus();}
      else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus();}
    }
    el?.addEventListener("keydown",key);
    return ()=>{el?.removeEventListener("keydown",key);if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[p.panel,p.open]);
  const full=p.panel==="menu";
  const names={menu:"Меню Алисы",plugins:"Плагины",scheduled:"Запланировано",profile:"Профиль",actions:"Быстрые действия",pin:"Яндекс Пин"};
  return <div className={"layer "+(full?"full":"sheet-layer")}><button className="scrim" aria-label="Закрыть панель" tabIndex={-1} onClick={()=>p.open(null)}/>
    <div className={full?"menu":"sheet "+(p.panel==="plugins"?"plugin-sheet":"")} role="dialog" aria-modal="true" aria-label={names[p.panel]} ref={ref} tabIndex={-1}>
      {full?<><div className="menu-head"><span className="wordmark"><img src="./alice.svg" alt=""/>алиса ai</span><button aria-label="Закрыть меню" className="icon-btn" onClick={()=>p.open(null)}><X/></button></div>
        <Modes mode={p.mode} select={m=>{p.setMode(m);p.open(null);}}/>
        <div className="menu-scroll"><nav><button onClick={p.startTask}><i className="asset-icon new-task" aria-hidden="true"/>Новая задача</button><button onClick={()=>p.open("plugins")}><i className="asset-icon menu-plug" aria-hidden="true"/>Плагины</button><button onClick={()=>p.open("scheduled")}><i className="asset-icon schedule" aria-hidden="true"/>Запланировано</button></nav>
        <h3>Умные устройства</h3><button className="pin-card" onClick={()=>p.open("pin")}><img src="./appearance/pin.png" alt=""/><span>Яндекс Пин<small>ИИ-устройство</small></span><i>Подробнее</i></button>
        <h3 className="recent-label">Недавние</h3>{p.recent.length?p.recent.map(r=><button key={r.task} className="recent-row" onClick={()=>p.pickTask(r.task)}>{r.title}</button>):<p className="empty-recent">Задач пока нет</p>}</div>
        <button className="account" onClick={()=>p.open("profile")}><span className="avatar">🐶</span><span>Гость Яндекс 01<small>{p.status}</small></span><Settings/></button></>:
      <><button className="grab" aria-label="Закрыть" onClick={()=>p.open(null)}><i/></button>
      {p.panel==="plugins"?<div className="sheet-scroll"><PluginList/></div>:<div className="sheet-scroll simple-sheet"><div className="sheet-title"><h2>{names[p.panel]}</h2><button aria-label="Закрыть" onClick={()=>p.open(null)}><X/></button></div>
      {p.panel==="profile"&&<><p>{p.status}</p>{(Object.keys(profileLabels) as Profile[]).map(key=><button key={key} className="option" onClick={()=>p.chooseProfile(key)}>{profileLabels[key]}{p.profile===key&&<Check/>}</button>)}<button className="option" onClick={p.toggleTheme}><SunMoon/>{p.light?"Тёмное оформление":"Светлое оформление"}</button></>}
      {p.panel==="scheduled"&&<p>Запланированных задач пока нет.</p>}
      {p.panel==="actions"&&<>{suggestions.map(s=><button key={s.title} className="option" onClick={()=>p.suggest(s.question)}>{s.title}<ChevronRight/></button>)}<button className="option" onClick={p.startTask}><MessageCirclePlus/>Новая задача</button></>}
      {p.panel==="pin"&&<div className="pin-detail"><img src="./appearance/pin.png" alt="Яндекс Пин"/><p>Носимое ИИ-устройство</p><button className="option" onClick={()=>p.suggest("Где в Яндекс 01 можно попробовать носимые ИИ-устройства?")}><Layers2/>Где попробовать в Яндекс 01?</button></div>}
      </div>}</>}
    </div></div>;
}
