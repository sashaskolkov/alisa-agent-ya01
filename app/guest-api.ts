let memorySession:string|undefined;
function session(){
  if(!memorySession){
    const fresh=crypto.randomUUID();
    try{
      memorySession=localStorage.getItem("ya01.alice.guest")||fresh;
      localStorage.setItem("ya01.alice.guest",memorySession);
    }catch{memorySession=fresh;}
  }
  return memorySession;
}

export function guestFetch(base:string,path:string,init:RequestInit={}){
  const headers=new Headers(init.headers);
  headers.set("X-Guide-Session",session());
  return fetch(base+path,{...init,headers,credentials:base?"omit":"same-origin"});
}
