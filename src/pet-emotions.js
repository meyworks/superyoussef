import {tintPixels} from './pet-rig.js';
export const EMOTIONS=Object.freeze({sad:{duration:5000,sound:'parentSad'},celebrate:{duration:9500,sound:'parentCelebrate'}});
export const isParentEmotion=type=>type==='parent-sad'||type==='parent-celebrate';
const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};
export function emotionFrame(kind,elapsed,reduced=false){
 const duration=EMOTIONS[kind].duration,weight=(.3+.7*ease(elapsed/220))*(1-ease((elapsed-duration+650)/650));
 if(kind==='sad')return{weight,headY:5*weight,headAngle:2*weight,left:-14*weight,right:14*weight,x:0,y:3*weight};
 return{weight,headY:0,headAngle:reduced?0:Math.sin(elapsed*.003)*2*weight,left:reduced?-3*weight:-Math.sin(elapsed*.009)*7*weight,right:reduced?3*weight:Math.sin(elapsed*.009)*7*weight,x:reduced?0:Math.sin(elapsed*.002)*4*weight,y:reduced?0:-Math.max(0,Math.sin(elapsed*.005))*16*weight};
}
// A transient visual director, deliberately with no save/domain mutation.
export class PetEmotions{
 constructor(pet){this.pet=pet;this.scene=pet.scene;this.nodes=[];}
 start(kind){
  if(this.pet.room!=='play'||!EMOTIONS[kind]||this.pet.inputOwner!=null)return;
  this.pet.sounds.stopAll();this.pet.app.stopEffects?.();this.pet.scene.game.sound.stopAll();
  this.pet.begin('parent-'+kind,EMOTIONS[kind].duration);this.active={kind,started:this.scene.time.now};
  if(this.scene.birdAnimator.smoothed)this.scene.birdAnimator.smoothed.sleep=0;this.pet.rig.restPose=0;
  this.origin={x:this.scene.home.x,y:this.scene.home.y};this.scene.tweens.killTweensOf(this.scene.bird);this.scene.bird.setPosition(this.origin.x,this.origin.y);
  this.pet.sounds.prime();this.pet.sounds.play(EMOTIONS[kind].sound);
  if(kind==='sad'){
   this.tears=Array.from({length:6},(_,i)=>{const image=this.scene.add.image(0,0,'pet-water-bead').setDisplaySize(6,10).setTint(0xb9efff);this.pet.rig.awakeGroup.add(image);this.nodes.push(image);return{image,eye:i%2,phase:Math.floor(i/2)/3};});
   this.pet.message('زعلان شوية… وبنهدى براحة.');
  }else{
   this.particles=Array.from({length:84},(_,i)=>{const balloon=i<6,image=this.scene.add.image(0,0,balloon?'pet-emotion-balloons':'v2-star').setDepth(32).setDisplaySize(balloon?70:6+i%13,balloon?110:6+i%13);if(!balloon)image.setTint([0xffe16b,0x73f1d0,0xff8dc7,0x8dbaff,0xdb9bff][i%5]);this.nodes.push(image);return{image,balloon,phase:(i*.754877666)%1,lane:(i*.569840291)%1,index:i};});
   for(const delay of [650,3650,6650])this.pet.later(delay,()=>this.pet.sounds.play('happy'));
   this.pet.message('يا سلام! فرحة كبيرة!');
  }
 }
 sadTexture(){
  const rig=this.pet.rig,key='parent-sad-registered-'+this.scene.sys.settings.key;
  if(this.look===rig.look&&this.scene.textures.exists(key))return key;
  const original=this.scene.textures.get('rig-bird-head-idle').getSourceImage(),source=this.scene.textures.get('pet-emotion-sad').getSourceImage(),canvas=document.createElement('canvas');canvas.width=400;canvas.height=440;const ctx=canvas.getContext('2d');
  // Measured opaque bounds align the new expression to the approved head, including scarf occlusion.
  ctx.drawImage(source,282,29,777,832,94,10,254,274);ctx.globalCompositeOperation='destination-in';ctx.drawImage(original,0,0);ctx.globalCompositeOperation='source-over';tintPixels(ctx,canvas,rig.appearance);
  if(this.scene.textures.exists(key))this.scene.textures.remove(key);this.scene.textures.addCanvas(key,canvas);this.look=rig.look;return key;
 }
 update(time){
  const a=this.active;if(!a)return;const pet=this.pet,s=this.scene,elapsed=time-a.started,calm=s.app.save.settings.reducedMotion,p=emotionFrame(a.kind,elapsed,calm);
  s.bird.setPosition(this.origin.x+p.x,this.origin.y+p.y);s.bird.angle=0;s.head.y+=p.headY;s.head.angle=p.headAngle;s.leftWing.angle=-9+p.left;s.rightWing.angle=9+p.right;
  if(a.kind==='sad'){
   if(p.weight>.04)s.head.setTexture(this.sadTexture());
   const m=s.head.getLocalTransformMatrix();for(const tear of this.tears||[]){const phase=(calm?tear.phase+.1:(elapsed/1350+tear.phase)%1),point=m.transformPoint((tear.eye?312:202)-s.head.displayOriginX,197+phase*52-s.head.displayOriginY);tear.image.setPosition(point.x,point.y).setAlpha(Math.sin(phase*Math.PI)*.88*p.weight);}
  }else for(const particle of this.particles||[]){const {image,phase,lane,balloon}=particle,w=s.scale.width,h=s.scale.height,progress=calm?phase:(elapsed/(balloon?9500:6500)+phase)%1;image.setPosition(balloon?(particle.index%2?w-34:34)+Math.sin(elapsed*.0008+phase)*8:lane*w,balloon?h+130-progress*(h+320):-35+progress*(h+85)).setAlpha((balloon?.85:.8)*p.weight);image.angle=balloon?0:calm?particle.index*31:particle.index*31+elapsed*.025;}
  const r=s.head.rotation,place=(image,x,y)=>image.setPosition(s.head.x+Math.cos(r)*x-Math.sin(r)*y,s.head.y+Math.sin(r)*x+Math.cos(r)*y).setRotation(r);place(pet.rig.hat,5,-99);place(pet.rig.glasses,15,-41);pet.rig.glasses.rotation=r-.115;
  document.getElementById('shell').dataset.parentEmotion=a.kind;
 }
 stop(){
  if(this.active){this.scene.bird.setPosition(this.origin.x,this.origin.y);if(this.scene.head?.scene)this.scene.head.setTexture(this.pet.rig.keys.idle);this.pet.message('المس العصفور ونلعب سوا');}
  this.active=null;for(const image of this.nodes)image.destroy();this.nodes=[];this.tears=[];this.particles=[];
  const shell=document.getElementById('shell');if(shell)delete shell.dataset.parentEmotion;
 }
 dispose(){this.stop();const key='parent-sad-registered-'+this.scene.sys.settings.key;if(this.scene.textures.exists(key))this.scene.textures.remove(key);}
}
