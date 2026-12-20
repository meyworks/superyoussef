import {foodMagic} from './bird-animation.js';
import {feedingReaction} from './bird-mood.js';
import {loadFoodAssets} from './scene-assets.js';
import {tummyZones} from './ui-layout.js';
import Phaser from 'phaser';
import {TummyWorld} from './gameplay-scenes.js';
import {tummyObjects,playFeeds,linkedRealEntry} from './feeding-play.js';
import {digestionFraction,birdMood,powerNames,todayEntries} from './food-domain.js';
import {powers,dayKey} from './domain.js';

export class RefinedTummyWorld extends TummyWorld{
 preload(){loadFoodAssets(this);}
 create(){
  this.currentArrivals=new Set();this.arrivalBusy=false;this.interaction=null;this.reaction=null;this.reactionIndex=0;
  super.create();
  this.motes=Array.from({length:12},(_,i)=>({image:this.add.image(0,0,'v2-star').setDisplaySize(4+i%3,4+i%3).setDepth(2).setAlpha(.35),phase:i/12}));
  this.events.once('shutdown',()=>{this.arrivalBusy=false;this.interaction=null;});
 }
 layout(){super.layout();const z=tummyZones(this.scale.width,this.scale.height);this.bird.setPosition(z.bird.x,z.bird.y);this.home={x:this.bird.x,y:z.bird.y,scale:this.bird.scaleX};this.tweens.killTweensOf(this.bird);this.interaction=null;}
 slots(){return tummyZones(this.scale.width,this.scale.height).slots.map(([x,y])=>({x,y}));}
 syncTargets(){const w=this.scale.width;const bird=document.getElementById('tummy-bird-tap');if(bird){bird.hidden=!!this.interaction;this.app.positionTarget('tummy-bird-tap',{x:this.bird.x-32,y:this.bird.y-40,width:64,height:80});bird.onclick=()=>this.reactBird();}this.nodes?.forEach(n=>this.app.positionTarget(`tummy-entry-${n.entry.id}`,{x:n.x-28,y:n.y-28,width:56,height:56}));}
 refreshHistory(){
  this.nodes?.forEach(n=>{this.tweens.killTweensOf(n.image);n.image.destroy();});this.nodes=[];
  this.entries=tummyObjects(this.app.save);this.capacity=this.scale.height<560?2:4;this.page=Math.max(0,Math.min(this.page,Math.ceil(this.entries.length/this.capacity)-1));
  const items=this.entries.slice().reverse().slice(this.page*this.capacity,this.page*this.capacity+this.capacity),slots=this.slots(),target=document.getElementById('tummy-food-targets');if(target)target.replaceChildren();
  items.forEach((entry,i)=>{const p=slots[i],image=this.add.image(p.x,p.y,`food-${entry.foodId}`).setDisplaySize(50,50).setDepth(5);const node={entry,image,x:p.x,y:p.y,slot:i};this.nodes.push(node);
   if(this.currentArrivals?.has(entry.id))image.alpha=0;
   if(target){const button=document.createElement('button');button.id=`tummy-entry-${entry.id}`;button.className='world-target tummy-food-hit';button.dataset.kind=entry.kind;button.dataset.foodId=entry.foodId;button.setAttribute('aria-label',this.app.save.catalog.find(f=>f.id===entry.foodId).nameAr);button.onclick=()=>this.interactFood(node);target.append(button);}
  });
  if(target&&this.entries.length>this.capacity){const pager=document.createElement('div');pager.className='tummy-food-pager';for(const[delta,name]of[[-1,'الأحدث'],[1,'الأقدم']]){const button=document.createElement('button');button.innerHTML=this.app.food.icon('undo')+`<span>${name}</span>`;button.disabled=delta<0?this.page===0:(this.page+1)*this.capacity>=this.entries.length;button.onclick=()=>{this.page+=delta;this.refreshHistory();};pager.append(button);}target.append(pager);}
  this.syncTargets();
 }
 reactBird(){
  const types=['chirp','curious','laugh','dance'],type=types[this.reactionIndex++%types.length];this.reaction={type,until:this.time.now+1600};this.reactingUntil=this.time.now+1600;
  const words={chirp:'أهلًا يا يوسف!',curious:'يا ترى إيه اللي على الرف؟',laugh:'ها ها! العصفور بيضحك!',dance:'يلا نرقص مع العصفور!'};
  const state=this.app.birdState();this.message(state.state==='low-energy'?'نرتاح شوية ونلعب سوا يا يوسف':words[type]);this.app.effect(state.state==='low-energy'?'rest':type==='dance'?'boing':'chirp');this.app.birdVoice(state.state==='low-energy'?'birdLow':state.state==='super'?'birdSuper':{chirp:'birdHello',curious:'birdCurious',laugh:'birdLaugh',dance:'birdDance'}[type]);
  if(!['low-energy','recovering'].includes(this.app.birdState().state))this.spark(this.bird.x,this.bird.y-35,5);
 }
 spark(x,y,count=5){if(this.app.save.settings.reducedMotion)return;for(let i=0;i<count;i++){const p=this.add.image(x,y,'v2-star').setDisplaySize(6,6).setDepth(25);this.tweens.add({targets:p,x:x+Math.cos(i/count*Math.PI*2)*25,y:y+Math.sin(i/count*Math.PI*2)*25-10,alpha:0,duration:550,onComplete:()=>p.destroy()});}}
 interactFood(node,{silent=false}={}){
  if(!node?.image.scene)return;
  const name=this.app.save.catalog.find(f=>f.id===node.entry.foodId).nameAr;if(!silent){this.message(`العصفور بيلعب مع ${name}!`);this.app.effect(this.app.birdState().state==='low-energy'?'rest':'chirp');}this.reactingUntil=this.time.now+2000;
  if(!silent)this.showFoodReaction(node.entry,node.x,node.y);
  if(this.app.save.settings.reducedMotion||birdMood(this.app.save)==='sleepy'||this.app.birdState().state==='low-energy')return;
  this.tweens.killTweensOf(this.bird);this.interaction={entryId:node.entry.id,phase:'flying',until:this.time.now+1900};
  this.tweens.add({targets:this.bird,x:Math.min(this.scale.width*.7,node.x-67),y:node.y+40,scaleX:this.home.scale*.84,scaleY:this.home.scale*.84,duration:500,ease:'Sine.inOut',onComplete:()=>{
   if(!this.interaction)return;this.interaction.phase='peck';this.time.delayedCall(650,()=>this.returnHome());
  }});
 }
 returnHome(){
  if(!this.bird.scene)return;
  this.tweens.killTweensOf(this.bird);this.interaction={...(this.interaction||{}),phase:'returning'};
  this.tweens.add({targets:this.bird,x:this.home.x,y:this.home.y,scaleX:this.home.scale,scaleY:this.home.scale,duration:550,ease:'Sine.inOut',onComplete:()=>{this.interaction=null;}});
 }
 arrival(){
  if(this.arrivalBusy||!this.scene.isActive())return;
  const experience=this.app.save.foodExperience||{},real=todayEntries(this.app.save).filter(e=>e.confirmed),seen=new Set(experience.playArrivalsSeen||[]),queue=[];
  experience.confirmedArrivalIds=(experience.confirmedArrivalIds||[]).filter(id=>real.some(e=>e.id===id));
  const realQueue=[...new Set([...(experience.confirmedArrivalIds||[]),...(experience.lastEntryId&&experience.arrivalSeen!==experience.lastEntryId?[experience.lastEntryId]:[])])];
  for(const id of realQueue){const entry=real.find(e=>e.id===id);if(entry)queue.push({...entry,kind:'recorded'});}
  for(const play of playFeeds(this.app.save)){if(!seen.has(play.id)){if(linkedRealEntry(this.app.save,play))seen.add(play.id);else queue.push(play);}}
  if(!queue.length)return;
  this.arrivalBusy=true;let remaining=queue.length,lastNode=null;
  const complete=entry=>{
   this.currentArrivals.delete(entry.id);
   const current=this.app.save.foodExperience||{};
   if(entry.kind==='play')seen.add(entry.id);else{current.confirmedArrivalIds=(current.confirmedArrivalIds||[]).filter(id=>id!==entry.id);current.arrivalSeen=entry.id;}
   current.playArrivalsSeen=[...new Set([...(current.playArrivalsSeen||[]),...seen])];this.app.save.foodExperience=current;
   if(--remaining)return;
   if(!current.confirmedArrivalIds?.length&&realQueue.includes(current.lastEntryId))current.arrivalSeen=current.lastEntryId;
   this.app.saveNow();this.arrivalBusy=false;document.getElementById('shell').dataset.foodArrival='settled';
   if(current.confirmedArrivalIds?.length){this.time.delayedCall(150,()=>this.arrival());return;}
   const discovered=(current.pendingDiscoveryGroups||[]).filter(g=>powers(this.app.save).groups.includes(g));current.pendingDiscoveryGroups=[];
   if(discovered.length){this.message(`يوسف اكتشف ${discovered.map(g=>powerNames[g]).join(' و ')}!`);if(this.app.birdState().state==='super')this.app.birdVoice('birdSuper');this.celebratingUntil=this.time.now+2000;this.spark(this.scale.width*.6,this.scale.height*.35,8);}
   else {const state=this.app.birdState();this.message(state.state==='low-energy'?'العصفور بيرتاح شوية. نلعب سوا يا يوسف!':state.state==='recovering'?'النور بيرجع والعيون بتصحصح!':state.source==='play'?'وصل الأكل الخيالي! يلا نلعب.':'سجل النهارده محفوظ. يلا نلعب!');}
   const day=dayKey(new Date(),this.app.save.settings.timezone);if(current.pendingCelebrationDay===day&&current.bonusDay!==day&&powers(this.app.save).celebrate){current.bonusDay=day;this.app.effect('celebrate');this.app.birdVoice('birdSuper');}
   this.app.saveNow();if(lastNode&&!this.app.save.settings.reducedMotion)this.time.delayedCall(160,()=>this.interactFood(this.nodes.find(n=>n.entry.id===lastNode.entry.id)||lastNode,{silent:true}));
  };
  queue.forEach((entry,i)=>{const node=this.nodes.find(n=>n.entry.id===entry.id);if(!node){complete(entry);return;}
   this.currentArrivals.add(entry.id);node.image.alpha=0;lastNode=node;
   this.time.delayedCall(i*200,()=>{
    document.getElementById('shell').dataset.foodArrival='arriving';
    const food=this.add.image(this.scale.width*.58,this.scale.height*.24,`food-${entry.foodId}`).setDisplaySize(46,46).setDepth(15),motion={t:0};
    const duration=this.app.save.settings.reducedMotion?120:700;
    this.tweens.add({targets:motion,t:1,duration,ease:'Sine.inOut',onUpdate:()=>{if(this.app.save.settings.reducedMotion){food.setPosition(node.x,node.y);food.alpha=motion.t;return;}food.setPosition(Phaser.Math.Interpolation.Bezier([this.scale.width*.58,this.scale.width*.43,node.x],motion.t),Phaser.Math.Interpolation.Bezier([this.scale.height*.24,node.y-25,node.y],motion.t));},onComplete:()=>{food.destroy();const current=this.nodes.find(n=>n.entry.id===entry.id);if(current?.image.scene)current.image.alpha=1;this.showFoodReaction(entry,node.x,node.y);complete(entry);}});
   });
  });
 }
 showFoodReaction(entry,x,y){
  const source=entry.kind==='recorded'?'recorded':'play',save=this.app.save;if(source==='recorded'&&!save.diaryEntries.some(e=>e.confirmed&&e.id===entry.id&&e.foodId===entry.foodId))return;
  const before=source==='play'?{...save,foodExperience:{...save.foodExperience,playEntries:(save.foodExperience?.playEntries||[]).filter(e=>e.id!==entry.id)}}:{...save,diaryEntries:save.diaryEntries.filter(e=>e.id!==entry.id)};
  foodMagic(this,feedingReaction(before,entry.foodId,{source}),x,y);
 }
 update(time){
  const calm=this.app.save.settings.reducedMotion,daily=this.app.birdState(),sleeping=birdMood(this.app.save)==='sleepy';
  const reaction=this.reaction&&time<this.reaction.until?this.reaction.type:null,peck=this.interaction?.phase==='peck',flying=!!this.interaction&&!peck;
  if(sleeping&&this.interaction){this.tweens.killTweensOf(this.bird);this.bird.setPosition(this.home.x,this.home.y).setScale(this.home.scale);this.interaction=null;}
  const pose=this.birdAnimator.update(time,daily,{touch:!!reaction,resting:sleeping,flying,reaction,peck});
  this.app.emitState('tummyBird',daily.state);
  if(!this.interaction)this.bird.setPosition(this.home.x+pose.x*this.home.scale,this.home.y+pose.y*this.home.scale).setScale(this.home.scale);
  this.bird.angle=calm||sleeping?0:flying?-4:0;this.syncTargets();
  let expired=false;
  for(const n of this.nodes){const p=digestionFraction(this.app.save,n.entry);if(p>=1){expired=true;continue;}n.image.setAlpha(this.currentArrivals.has(n.entry.id)?0:1-p*.85).setDisplaySize(50*(1-p*.3),50*(1-p*.3));n.image.y=n.y+(calm?0:Math.sin(time*.002+n.slot)*2-(p>.8?(p-.8)*35:0));}
  if(expired)this.refreshHistory();
  for(const mote of this.motes||[]){mote.image.visible=!calm;const t=(time*.000045+mote.phase)%1;mote.image.setPosition(this.scale.width*(.58+Math.sin(t*Math.PI*4)*.14),this.scale.height*(.24+t*.46));mote.image.alpha=.2+Math.sin(t*Math.PI)*.25;}
 }
}
