"use client";
import {useEffect,useState,type ReactNode} from "react";
import {Navigation,Wifi} from "lucide-react";

export function Phone({children,light,recording,viewportHeight}:{viewportHeight:number|null;children:ReactNode;light:boolean;recording:boolean}){
  const [time,setTime]=useState("");
  useEffect(()=>{
    document.documentElement.dataset.iphone=/iPhone|iPod/.test(navigator.userAgent)?"yes":"no";
    const update=()=>setTime(new Intl.DateTimeFormat("ru-RU",{hour:"2-digit",minute:"2-digit"}).format(Date.now()));
    update(); const timer=setInterval(update,10000);return ()=>clearInterval(timer);
  },[]);
  return <main className={"stage"+(viewportHeight?" keyboard-open":"")} style={viewportHeight?{height:viewportHeight}:undefined}><div className="hardware">
    <i className="side-key action" aria-hidden="true"/><i className="side-key volume" aria-hidden="true"/><i className="side-key power" aria-hidden="true"/>
    <section className={"phone"+(light?" light":"")} aria-label="Алиса AI">
      <div className="status" aria-hidden="true"><div className="clock">{time}<Navigation size={12} fill="currentColor"/></div><span className="island"/>
      <div className="indicators">{recording&&<i className="mic-dot"/>}<span className="signal"><i/><i/><i/><i/></span><Wifi size={18} strokeWidth={3}/><span className="battery"><b>46</b></span></div></div>
      {children}<i aria-hidden="true" className="home-indicator"/>
    </section>
  </div></main>;
}
