"use client";
import {useEffect,useRef,useState} from "react";
type SpeechEvent={results:ArrayLike<{0:{transcript:string}}>};
type Speech={
 lang:string;interimResults:boolean;continuous:boolean;start:()=>void;stop:()=>void;abort:()=>void;
 onstart:(()=>void)|null;onresult:((event:SpeechEvent)=>void)|null;
 onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;
};
type SpeechWindow=Window & {SpeechRecognition?:new()=>Speech;webkitSpeechRecognition?:new()=>Speech};

export function useDictation(notify:(message:string)=>void){
  const active=useRef<Speech|null>(null);
  const started=useRef(0);
  const latest=useRef("");
  const onStopped=useRef<((value:string)=>void)|null>(null);
  const [phase,setPhase]=useState<"off"|"starting"|"listening"|"paused">("off");
  const [seconds,setSeconds]=useState(0);
  const [transcript,setTranscript]=useState("");
  function cancel(){
    const recognition=active.current;
    active.current=null;onStopped.current=null;
    recognition?.abort();
    latest.current="";setTranscript("");setPhase("off");setSeconds(0);
  }
  useEffect(()=>()=>{const r=active.current;active.current=null;r?.abort();},[]);
  useEffect(()=>{
    if(phase!=="listening")return;
    const timer=setInterval(()=>setSeconds(Math.floor((Date.now()-started.current)/1000)),250);
    return ()=>clearInterval(timer);
  },[phase]);
  function start(){
    if(active.current)return;
    const native=window as SpeechWindow;
    const Constructor=native.SpeechRecognition||native.webkitSpeechRecognition;
    if(!Constructor){notify("Здесь можно надиктовать вопрос микрофоном клавиатуры.");return;}
    const r=new Constructor();active.current=r;latest.current="";setTranscript("");setSeconds(0);
    r.lang="ru-RU";r.interimResults=true;r.continuous=true;
    r.onstart=()=>{if(active.current===r){started.current=Date.now();setPhase("listening");}};
    r.onresult=event=>{
      if(active.current!==r)return;
      latest.current=Array.from(event.results).map(item=>item[0].transcript).join(" ").trim();
      setTranscript(latest.current);
    };
    r.onerror=event=>{
      if(active.current!==r)return;
      cancel();
      notify(event.error==="not-allowed"?"Разрешите микрофон в настройках браузера или напишите вопрос.":"Не удалось расслышать. Попробуйте ещё раз или напишите вопрос.");
    };
    r.onend=()=>{
      if(active.current!==r)return;
      active.current=null;
      const done=onStopped.current;onStopped.current=null;
      if(done){setPhase("off");done(latest.current);return;}
      if(latest.current)setPhase("paused");
      else {setPhase("off");notify("Не удалось расслышать вопрос.");}
    };
    setPhase("starting");
    try{r.start();}catch{cancel();notify("Микрофон сейчас недоступен. Можно написать вопрос.");}
  }
  function finish(done?:(value:string)=>void){
    if(active.current){onStopped.current=done||null;active.current.stop();}
    else if(done){setPhase("off");done(latest.current);}
  }
  return {phase,seconds,transcript,start,finish,cancel};
}
