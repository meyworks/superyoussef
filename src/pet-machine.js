// One transient owner controls the pose/audio. Nutrition, care and appearance are independent inputs.
export class PetMachine{
 constructor(cancel=()=>{}){this.cancel=cancel;this.generation=0;this.active=null;}
 start(type,data={},duration=3000,now=performance.now()){this.end('replaced');const token=++this.generation;this.active={type,data,started:now,until:now+duration,token};return token;}
 current(now=performance.now()){if(this.active&&now>=this.active.until)this.end('complete');return this.active;}
 valid(token){return this.active?.token===token;}
 end(reason='cancel'){const previous=this.active;this.active=null;this.generation++;if(previous)this.cancel(previous,reason);}
}
