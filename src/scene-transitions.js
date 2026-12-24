// One bounded transaction at a time; repeated requests coalesce to the latest room.
// The adapter retains the previous scene until the incoming scene has fully created.
export class SceneTransitions{
 constructor(adapter,{timeout=6000}={}){this.adapter=adapter;this.timeout=timeout;this.busy=false;this.pending=null;this.generation=0;this.history=[];}
 go(next){
  if(this.busy){this.pending=next;return this.promise;}
  if(next===this.adapter.current())return Promise.resolve(true);
  this.busy=true;this.pending=next;try{this.adapter.lock(true);}catch(error){this.busy=false;this.adapter.emergency(error);return Promise.resolve(false);}
  this.promise=Promise.resolve().then(async()=>{let ok=true;while(this.pending){const to=this.pending;this.pending=null;if(to!==this.adapter.current())ok=await this.step(to);if(!ok){this.pending=null;break;}}return ok;}).finally(()=>{this.busy=false;this.active=null;this.promise=null;try{this.adapter.lock(false);}catch(error){this.adapter.emergency(error);}});
  return this.promise;
 }
 step(to){return new Promise(resolve=>{
  const from=this.adapter.current(),token=++this.generation,started=performance.now();let settled=false,cleanup;
  const settle=(ok,error)=>{
   if(settled)return;settled=true;clearTimeout(timer);try{cleanup?.();}catch(cleanupError){error=cleanupError;ok=false;}
   try{if(ok)this.adapter.commit(to,from);else this.adapter.rollback(to,from,error);}catch(fatal){ok=false;try{this.adapter.emergency(fatal);}catch(lastError){console.error('Transition recovery',lastError);}}
   this.history.push({from,to,ok,reason:error?.message||null,ms:Math.round(performance.now()-started)});this.history=this.history.slice(-32);this.active=null;resolve(ok);
  };
  const fail=error=>settle(false,error instanceof Error?error:new Error(String(error)));
  const timer=setTimeout(()=>fail(new Error('transition-timeout')),this.timeout);
  this.active={from,to,token,fail};
  try{cleanup=this.adapter.open(to,from,key=>{if(key===to)settle(true);},fail);if(settled)cleanup?.();}catch(error){fail(error);}
 });}
 cancel(reason='transition-interrupted'){this.pending=null;this.active?.fail(new Error(reason));}
}
