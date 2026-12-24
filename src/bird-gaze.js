// Native 400x440 head coordinates. Only these fixed sclera interiors may change.
export const EYES=Object.freeze([
 {cx:222,cy:162,rx:26,ry:27,left:15,right:5,vertical:7,bounds:[166,126,81,71]},
 {cx:302,cy:154,rx:19,ry:25,left:6,right:6,vertical:6,bounds:[282,120,46,65]},
]);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function gazeOffsets(point){
 if(!point)return EYES.map(()=>({x:0,y:0}));
 const cross=Math.exp(-(((point.x-274)/32)**2+((point.y-194)/30)**2));
 return EYES.map((eye,i)=>{const dx=point.x-eye.cx,dy=point.y-eye.cy,x=dx/Math.hypot(dx,110)*(dx<0?eye.left:eye.right)+(i?-3:3)*cross;
  return{x:clamp(x,-eye.left,eye.right),y:clamp(dy/Math.hypot(dy,120)*eye.vertical+cross*2,-eye.vertical,eye.vertical)};
 });
}
export class GazeFocus{
 constructor(){this.pointer=null;this.point=null;this.until=0;}
 observe(type,id,point,now,{mouse=false,primary=true}={}){
  if(!primary)return;
  if(type==='down'){if(this.pointer!=null&&this.pointer!==id)return;this.pointer=id;this.point=point;this.until=Infinity;}
  if(type==='move'&&(this.pointer===id||mouse&&this.pointer==null)){this.point=point;if(this.pointer==null)this.until=now+1000;}
  if((type==='up'||type==='cancel')&&this.pointer===id){this.pointer=null;this.until=type==='cancel'?0:now+1000;}
 }
 target(now){return now<this.until?this.point:null;}
 reset(){this.pointer=null;this.point=null;this.until=0;}
}
function eyePath(ctx,i){
 ctx.beginPath();
 if(!i){ctx.moveTo(168,166);ctx.bezierCurveTo(168,146,187,130,206,129);ctx.bezierCurveTo(225,125,242,140,245,160);ctx.bezierCurveTo(249,181,226,194,204,194);ctx.bezierCurveTo(184,195,167,185,168,166);}
 else{ctx.moveTo(284,145);ctx.bezierCurveTo(282,129,289,122,297,122);ctx.bezierCurveTo(311,123,322,144,326,163);ctx.bezierCurveTo(332,181,318,184,308,181);ctx.bezierCurveTo(297,176,286,161,284,145);}
 ctx.closePath();
}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
export class BirdGaze{
 constructor(rig){
  this.rig=rig;this.scene=rig.scene;this.focus=new GazeFocus();this.offsets=EYES.map(()=>({x:0,y:0}));this.renderCount=0;this.nextGlance=0;this.nextBlink=0;this.listeners=[];
  for(const [name,type]of [['pointerdown','down'],['pointermove','move'],['pointerup','up'],['pointercancel','cancel']]){
   const handler=e=>{if(document.hidden||document.getElementById('shell')?.dataset.modal==='true')return;const c=this.scene.game.canvas.getBoundingClientRect();if(type==='down'&&(e.clientX<c.left||e.clientX>c.right||e.clientY<c.top||e.clientY>c.bottom))return;
    const events=e.getCoalescedEvents?.(),last=events?.length?events[events.length-1]:e;
    this.focus.observe(type,e.pointerId,{x:clamp(last.clientX,c.left,c.right),y:clamp(last.clientY,c.top,c.bottom)},this.scene.time.now,{mouse:e.pointerType==='mouse',primary:e.isPrimary!==false});
   };document.addEventListener(name,handler,{capture:true,passive:true});this.listeners.push([name,handler]);
  }
  this.visibility=()=>this.focus.reset();document.addEventListener('visibilitychange',this.visibility);window.addEventListener('blur',this.visibility);
 }
 prepare(source){
  if(this.source===source)return;this.source=source;const w=source.width,h=source.height;this.plate=canvas(w,h);const ctx=this.plate.getContext('2d');ctx.drawImage(source,0,0);
  this.irises=EYES.map((eye,i)=>{
   const tile=canvas(eye.bounds[2],eye.bounds[3]),p=tile.getContext('2d');p.save();p.translate(-eye.bounds[0],-eye.bounds[1]);eyePath(p,i);p.clip();p.beginPath();p.ellipse(eye.cx,eye.cy,eye.rx,eye.ry,i?-.24:0,0,Math.PI*2);p.clip();p.drawImage(source,0,0);p.restore();
   // Reconstruct the tiny sclera area exposed by moving the ORIGINAL iris.
   ctx.save();eyePath(ctx,i);ctx.clip();ctx.beginPath();ctx.ellipse(eye.cx,eye.cy,eye.rx+1,eye.ry+1,i?-.24:0,0,Math.PI*2);const white=ctx.createLinearGradient(0,eye.cy-eye.ry,0,eye.cy+eye.ry);white.addColorStop(0,'#faf6f7');white.addColorStop(1,'#dcdde5');ctx.fillStyle=white;ctx.fill();ctx.restore();return tile;
  });
  if(!this.output){this.output=canvas(w,h);this.texture=this.scene.textures.addCanvas('bird-gaze-'+this.scene.sys.settings.key,this.output);}
  const out=this.output.getContext('2d');out.clearRect(0,0,w,h);out.drawImage(this.plate,0,0);this.signature=null;
 }
 update(time,options={}){
  const head=this.scene.head,keys=this.rig.keys,action=options.petAction?.type,closed=options.petBlink||options.sleeping||this.scene.sleep.visible&&this.scene.sleep.alpha>.05||head.texture.key===keys.blink||!head.visible||head.alpha<.1||['parent-sad','parent-celebrate','settle','stretch','pie','milk','speaking','listening'].includes(action);
  const modal=document.getElementById('shell')?.dataset.modal==='true',dt=clamp(time-(this.lastTime??time-16),1,50);this.lastTime=time;
  if(closed||modal||document.hidden){if(modal||document.hidden)this.focus.reset();this.suspended=true;return;}
  this.suspended=false;const calm=this.scene.app.save.settings.reducedMotion,point=this.focus.target(time);let local=null;
  if(point){const r=this.scene.game.canvas.getBoundingClientRect(),p=head.getWorldTransformMatrix().applyInverse((point.x-r.left)*this.scene.scale.width/r.width,(point.y-r.top)*this.scene.scale.height/r.height);local={x:p.x+head.displayOriginX,y:p.y+head.displayOriginY};this.nextGlance=time+6500;}
  if(!this.nextGlance)this.nextGlance=time+6500;
  if(!point&&!calm&&time>this.nextGlance){this.glance={until:time+800,x:Math.random()<.5?-3:2,y:-1+Math.random()*2};this.nextGlance=time+6500+Math.random()*3500;}
  const desired=gazeOffsets(local);if(!point&&this.glance?.until>time)for(const p of desired){p.x=this.glance.x;p.y=this.glance.y;}
  const blend=1-Math.exp(-dt/(calm?160:90));for(let i=0;i<2;i++)for(const axis of ['x','y']){this.offsets[i][axis]+=(desired[i][axis]-this.offsets[i][axis])*blend;if(Math.abs(this.offsets[i][axis])<.025)this.offsets[i][axis]=0;}
  // Existing expression blinks always win; an occasional idle blink uses the approved closed-eye artwork.
  if(!this.nextBlink)this.nextBlink=time+3000+Math.random()*2200;
  if(!action&&time>this.nextBlink){this.blinkUntil=time+120;this.nextBlink=time+3200+Math.random()*2600;}
  if(!action&&time<this.blinkUntil){head.setTexture(keys.blink);return;}
  if(this.offsets.every(p=>Math.abs(p.x)+Math.abs(p.y)<.04)){head.setTexture(keys.idle);return;}
  this.prepare(this.scene.textures.get(keys.idle).getSourceImage());
  const signature=this.offsets.flatMap(p=>[Math.round(p.x*8),Math.round(p.y*8)]).join(':');
  if(signature!==this.signature&&time-(this.lastRender??-100)>32){
   const ctx=this.output.getContext('2d');for(let i=0;i<2;i++){const b=EYES[i].bounds;ctx.clearRect(...b);ctx.drawImage(this.plate,...b,...b);ctx.save();eyePath(ctx,i);ctx.clip();ctx.drawImage(this.irises[i],b[0]+this.offsets[i].x,b[1]+this.offsets[i].y);ctx.restore();}
   this.texture.refresh();this.signature=signature;this.lastRender=time;this.renderCount++;
  }
  head.setTexture(this.texture);
 }
 dispose(){
  if(this.disposed)return;this.disposed=true;
  for(const [name,fn]of this.listeners)document.removeEventListener(name,fn,true);this.listeners=[];
  document.removeEventListener('visibilitychange',this.visibility);window.removeEventListener('blur',this.visibility);
  // Phaser destroys the display list BEFORE custom scene shutdown listeners run.
  // Never restore a texture onto a destroyed Image; only release our global texture.
  const head=this.scene.head;
  if(this.texture){if(head?.scene&&head.texture===this.texture)head.setTexture(this.rig.keys.idle);if(this.scene.textures.exists(this.texture.key))this.scene.textures.remove(this.texture.key);}
  this.texture=null;this.output=null;this.plate=null;this.irises=null;this.source=null;this.focus.reset();
 }
}
