import {birdPose} from './bird-motion.js';
import {foodEffects} from './bird-mood.js';

export class BirdAnimator{
 constructor(scene,{root,left,right,body,head,sleep}){
  Object.assign(this,{scene,root,left,right,body,head,sleep});this.bodySize={w:body.displayWidth,h:body.displayHeight};this.headBaseY=head.y;
  this.aura=scene.add.image(0,0,'magic-glow').setDisplaySize(320,320).setAlpha(.12);root.addAt(this.aura,0);
  this.stars=Array.from({length:4},()=>scene.add.image(0,0,'v2-star').setDisplaySize(23,23).setVisible(false));root.add(this.stars);
  this.smoothed=null;this.started=scene.time.now;
 }
 update(time,daily,options={}){
  if(this.lastState!==daily.state){this.lastState=daily.state;this.started=time;}
  const calm=!!(this.scene.app.save.settings.reducedMotion||options.calm),pose=birdPose(daily,time-this.started,{...options,calm});
  if(options.petRoom)Object.assign(pose,{wing:-9,headAngle:0,headY:20,bodyScale:1,x:0,y:0,stars:false,glow:Math.min(.1,pose.glow)});
  if(options.explicitSleep)pose.sleep=options.resting?1:0;const amount=calm?1:1-Math.exp(-Math.min(64,Math.max(1,time-(this.lastTime??time-16)))/160);this.lastTime=time;
  if(!this.smoothed)this.smoothed={...pose};
  for(const key of ['sleep','wing','headAngle','headY','glow'])this.smoothed[key]+=(pose[key]-this.smoothed[key])*amount;
  const p=this.smoothed,poseHandoff=options.petRoom?Number(p.sleep>=.5):p.sleep,awake=1-poseHandoff;
  this.left.setAlpha(awake);this.right.setAlpha(awake);this.body.setAlpha(awake);this.head.setAlpha(awake);this.sleep.setAlpha(poseHandoff);
  for(const node of[this.left,this.right,this.body,this.head])node.visible=awake>.005;this.sleep.visible=poseHandoff>.005;
  this.left.angle=p.wing;this.right.angle=-p.wing;this.head.angle=p.headAngle;this.head.y=this.headBaseY+(this.headKeys?Math.max(-4,Math.min(4,p.headY-20)):p.headY-20);
  this.head.setTexture(pose.blink?(this.headKeys?.blink||'rig-bird-head-blink'):(this.headKeys?.idle||'rig-bird-head-idle'));
  this.body.setDisplaySize(this.bodySize.w,this.bodySize.h*pose.bodyScale);this.sleep.y=28;this.sleep.setDisplaySize(190,130*pose.bodyScale);
  this.aura.setTint(daily.state==='super'?0xffdf83:daily.hydrated?0x91e8ff:0xc1b4ff).setAlpha(p.glow).setVisible(!options.resting);
  this.stars.forEach((star,i)=>{star.visible=pose.stars&&!options.resting;const a=calm?i*Math.PI/2:time*.0017+i*2.1;star.setPosition(Math.cos(a)*104,Math.sin(a)*93-12).setAlpha(calm?.8:.65+Math.sin(a)*.25);});
  this.scene.app.emitState('birdMood',daily.state);this.scene.app.emitState('birdSource',daily.source);
  const shell=document.getElementById('shell');if(shell){shell.dataset.birdMood=daily.state;shell.dataset.birdSource=daily.source;shell.dataset.birdVariety=String(daily.variety);shell.dataset.birdHydrated=String(daily.hydrated);shell.dataset.birdRecovery=String(Math.round(daily.recoveryProgress*100));}
  return pose;
 }
}

export function foodMagic(scene,reaction,x,y,{instant=false}={}){
 const app=scene.app,effect=reaction.effect;
 const low=reaction.nextDaily?.state==='low-energy',recover=reaction.nextDaily?.state==='recovering';
 const voice=instant?(effect?.voice||'foodCalm'):low&&reaction.daily.state!=='low-energy'?'birdLow':recover&&reaction.daily.state!=='recovering'?'birdRecover':effect?.voice||'birdTreat';
 app.birdVoice?.(voice);app.effect(instant?(effect?.sound||'rest'):low?'rest':effect?.sound||'tap');
 // Recovery is an introduction, not a replacement for that food's own voice.
 // A navigation/mute/new utterance cancels the hand-off by replacing current.
 if(voice==='birdRecover'&&effect){const audio=app.voice?.current;audio?.addEventListener?.('ended',()=>{if(app.voice.current===audio)app.birdVoice?.(effect.voice);},{once:true});}
 if(!effect)return;
 const calm=app.save.settings.reducedMotion,key='game-ui-'+effect.icon;
 if(!scene.textures.exists(key))return;
 const badge=scene.add.image(x,y,key).setDisplaySize(29,29).setDepth(35),water=effect.kind==='hydration';
 if(calm){badge.alpha=.85;scene.time.delayedCall(900,()=>badge.destroy());return;}
 scene.tweens.add({targets:badge,y:y-(water?36:27),alpha:0,duration:water?1600:1150,ease:'Sine.inOut',onComplete:()=>badge.destroy()});
 const count=water?4:reaction.discoveries.length?6:3;
 for(let i=0;i<count;i++){
  const image=scene.add.image(x,y,water?key:'v2-star').setDisplaySize(water?12:7,water?12:7).setTint(effect.tint).setDepth(34),a=i/count*Math.PI*2;
  const dx=effect.kind==='shield'?Math.cos(a)*30:effect.kind==='energy'?22+i*5:Math.cos(a)*23;
  const dy=water?-20-i*8:effect.kind==='strength'?-30-i*3:Math.sin(a)*20-10;
  scene.tweens.add({targets:image,x:x+dx,y:y+dy,alpha:0,angle:water?0:80,duration:water?1200:800,onComplete:()=>image.destroy()});
 }
}
