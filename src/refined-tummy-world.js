import {foodMagic} from './bird-animation.js';
import {feedingReaction,foodFeeling} from './bird-mood.js';
import {loadFoodAssets} from './scene-assets.js';
import {tummyZones} from './ui-layout.js';
import {TummyWorld} from './gameplay-scenes.js';
import {digestionFraction} from './food-domain.js';
import {roomFoods,deleteRoomFood,undoRoomFood,canUndoRoomFood,commitFoodChange} from './feeding-actions.js';
import {FoodGesture} from './food-gesture.js';
import {PetController} from './pet-controller.js';

export class RefinedTummyWorld extends TummyWorld{
 preload(){loadFoodAssets(this);}
 create(){
  this.gesture=new FoodGesture();this.currentArrivals=new Set();this.arrivalGeneration=0;this.arrivalBusy=false;this.interaction=null;this.instant=null;this.home=null;this.look=0;this.reactionIndex=0;this.flightGeneration=0;this.deleting=false;
  super.create();
  this.pet=new PetController(this);this.pet.bindTouchPlane();
  this.motes=Array.from({length:12},(_,i)=>({image:this.add.image(0,0,'v2-star').setDisplaySize(4+i%3,4+i%3).setDepth(2).setAlpha(.35),phase:i/12}));
  const cancel=()=>this.cancelDrag();this.game.events.on('modal',cancel);window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',cancel);
  this.events.once('shutdown',()=>{this.pet?.dispose();this.pet=null;this.cancelDrag();this.stopFlight();this.arrivalGeneration++;this.instant=null;this.home=null;this.game.events.off('modal',cancel);window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',cancel);const d=document.getElementById('shell')?.dataset;if(d){delete d.foodDrag;delete d.birdFlight;delete d.birdInstant;}});
 }
 layout(){
  if(!this.bird)return;this.cancelDrag();
  const w=this.scale.width,h=this.scale.height,z=tummyZones(w,h),source=this.background.texture.getSourceImage(),s=Math.max(w/source.width,h/source.height);
  this.background.setPosition(0,h/2).setDisplaySize(source.width*s,source.height*s);
  const previous=this.home;this.home={x:Math.max(z.bird.x,165*w/390*.65+8),y:z.bird.y,scale:w/390*.65};this.bird.setScale(this.home.scale);
  if(previous)this.returnHome();else this.bird.setPosition(this.home.x,this.home.y);
  this.refreshHistory();
  this.pet?.layout();
 }
 slots(){return tummyZones(this.scale.width,this.scale.height).slots.map(([x,y])=>({x,y}));}
 syncTargets(){
  if(!this.home)return;
  const bird=document.getElementById('tummy-bird-tap');if(bird){bird.hidden=!!this.interaction||!!this.pet;this.app.positionTarget(bird.id,{x:this.bird.x-32,y:this.bird.y-40,width:64,height:80});bird.onclick=()=>this.reactBird();}
  this.pet?.syncUI();
  for(const n of this.nodes||[]){this.app.positionTarget(`tummy-entry-${n.entry.id}`,{x:n.x-28,y:n.y-28,width:56,height:56});const button=document.getElementById(`tummy-entry-${n.entry.id}`);if(button)button.disabled=this.currentArrivals.has(n.entry.id);}
  const undo=document.getElementById('tummy-undo');if(undo){undo.hidden=!canUndoRoomFood(this.app.save);if(!undo.dataset.bound){
   undo.dataset.bound='true';
   undo.onpointerdown=e=>{if(e.button>0)return;e.preventDefault();undo.pressedPointer=e.pointerId;undo.setPointerCapture(e.pointerId);};
   undo.onpointerup=e=>{if(undo.pressedPointer!==e.pointerId)return;delete undo.pressedPointer;if(undo.hasPointerCapture(e.pointerId))undo.releasePointerCapture(e.pointerId);const r=undo.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)this.undoDeletion();};
   undo.onpointercancel=()=>{delete undo.pressedPointer;};undo.onlostpointercapture=()=>{delete undo.pressedPointer;};undo.onclick=e=>{if(e.detail===0)this.undoDeletion();};
  }}
  const bin=document.getElementById('tummy-trash');if(bin)bin.onclick=()=>{this.message('ط§ط³ط­ط¨ ط§ظ„ط£ظƒظ„ط© ظ„ظ„ط³ظ„ط©طŒ ظˆظ„ظˆ ط¨ط§ظ„ط؛ظ„ط· ط±ط¬ظ‘ط¹ظ‡ط§ ط¨ط§ظ„ط³ظ‡ظ…!');this.app.effect('tap');};
 }
 refreshHistory(){
  if(!this.bird)return;this.cancelDrag();this.arrivalGeneration++;this.arrivalBusy=false;this.currentArrivals?.clear();
  this.nodes?.forEach(n=>{this.tweens.killTweensOf(n.image);n.image.destroy();});this.nodes=[];
  this.entries=roomFoods(this.app.save);this.capacity=4;this.page=Math.max(0,Math.min(this.page,Math.ceil(this.entries.length/this.capacity)-1));
  const pending=this.app.save.foodExperience?.confirmedArrivalIds||[];
  if(pending.length&&!this.interaction){const i=this.entries.slice().reverse().findIndex(e=>pending.includes(e.id));if(i>=0)this.page=Math.floor(i/this.capacity);}
  const items=this.entries.slice().reverse().slice(this.page*this.capacity,(this.page+1)*this.capacity),slots=this.slots(),target=document.getElementById('tummy-food-targets');target?.replaceChildren();
  items.forEach((entry,i)=>{
   const p=slots[i],image=this.add.image(p.x,p.y,`food-${entry.foodId}`).setDisplaySize(50,50).setDepth(5),node={entry,image,x:p.x,y:p.y,slot:i};this.nodes.push(node);
   if(target){const button=document.createElement('button');button.id=`tummy-entry-${entry.id}`;button.className='world-target tummy-food-hit';button.dataset.kind='recorded';button.dataset.foodId=entry.foodId;button.setAttribute('aria-label',this.app.save.catalog.find(f=>f.id===entry.foodId).nameAr);this.bindFood(button,node);target.append(button);}
  });
  for(const node of this.nodes)node.image.visible=!this.pet||this.pet.room==='tummy';
  if(target&&this.entries.length>this.capacity){const pager=document.createElement('div');pager.className='tummy-food-pager';for(const[delta,name]of[[-1,'ط§ظ„ط£ط­ط¯ط«'],[1,'ط§ظ„ط£ظ‚ط¯ظ…']]){const button=document.createElement('button');button.setAttribute('aria-label',name);button.innerHTML=this.app.food.icon('undo')+`<span>${name}</span>`;button.disabled=delta<0?this.page===0:(this.page+1)*this.capacity>=this.entries.length;button.onclick=()=>{this.stopFlight();this.interaction=null;this.page+=delta;this.refreshHistory();this.returnHome();};pager.append(button);}target.append(pager);}
  if(this.interaction?.entryId&&!this.nodes.some(n=>n.entry.id===this.interaction.entryId))this.returnHome();this.syncTargets();
  if(!document.hidden)this.time.delayedCall(80,()=>this.arrival());
 }
 point(event){const r=document.getElementById('shell').getBoundingClientRect();return{x:event.clientX-r.left,y:event.clientY-r.top};}
 bindFood(button,node){
  button.onpointerdown=e=>{if(e.button>0||this.deleting)return;const p=this.point(e);if(!this.gesture.start(e.pointerId,node.entry.id,p.x,p.y))return;e.preventDefault();button.setPointerCapture(e.pointerId);this.dragNode=node;this.app.effect('tap');};
  button.onpointermove=e=>{const p=this.point(e),gesture=this.gesture.move(e.pointerId,p.x,p.y);if(!gesture?.moved)return;e.preventDefault();if(!node.dragStarted){node.dragStarted=true;this.tweens.killTweensOf(node.image);node.returning=false;this.instant=null;this.returnHome();}node.image.setPosition(p.x,p.y).setDisplaySize(62,62).setDepth(45);button.dataset.dragging='true';document.getElementById('shell').dataset.foodDrag=node.entry.id;const bin=document.getElementById('tummy-trash');if(bin)bin.dataset.active=String(this.overBin(p));};
  button.onpointerup=e=>{const gesture=this.gesture.end(e.pointerId);if(!gesture)return;e.preventDefault();this.dragNode=null;node.dragStarted=false;button.dataset.dragging='false';if(button.hasPointerCapture(e.pointerId))button.releasePointerCapture(e.pointerId);delete document.getElementById('shell').dataset.foodDrag;const p=this.point(e),hit=gesture.moved&&this.overBin(p);this.highlightBin(false);if(hit)this.deleteFood(node);else if(gesture.moved)this.restorePosition(node);else this.interactFood(node);};
  button.onpointercancel=()=>this.cancelDrag();button.onlostpointercapture=()=>{if(this.gesture.active?.id===node.entry.id)this.cancelDrag();};button.onclick=e=>{if(e.detail===0)this.interactFood(node);};
 }
 overBin(p){const bin=document.getElementById('tummy-trash'),shell=document.getElementById('shell');if(!bin)return false;const b=bin.getBoundingClientRect(),s=shell.getBoundingClientRect();return p.x>=b.left-s.left&&p.x<=b.right-s.left&&p.y>=b.top-s.top&&p.y<=b.bottom-s.top;}
 highlightBin(active){const bin=document.getElementById('tummy-trash');if(bin)bin.dataset.active=String(active);}
 cancelDrag(){const a=this.gesture?.cancel();if(this.dragNode?.image?.scene){this.dragNode.dragStarted=false;this.restorePosition(this.dragNode);}this.dragNode=null;if(a){const b=document.getElementById('tummy-entry-'+a.id);if(b){b.dataset.dragging='false';if(b.hasPointerCapture(a.pointer))b.releasePointerCapture(a.pointer);}}this.highlightBin(false);const d=document.getElementById('shell')?.dataset;if(d)delete d.foodDrag;}
 restorePosition(node){if(!node.image.scene)return;this.tweens.killTweensOf(node.image);if(this.app.save.settings.reducedMotion)node.image.setPosition(node.x,node.y).setDisplaySize(50,50).setDepth(5);else{node.returning=true;this.tweens.add({targets:node.image,x:node.x,y:node.y,displayWidth:50,displayHeight:50,duration:180,onComplete:()=>{node.returning=false;if(node.image.scene)node.image.setDepth(5);}});}}
 deleteFood(node){
  const x=node.image.x,y=node.image.y,key=node.image.texture.key;try{commitFoodChange(this.app,save=>deleteRoomFood(save,node.entry.id));}catch(error){this.app.toast(error.message);this.restorePosition(node);return;}
  this.stopFlight();this.interaction=null;this.instant=null;this.deleting=true;
  const bin=document.getElementById('tummy-trash').getBoundingClientRect(),shell=document.getElementById('shell').getBoundingClientRect(),ghost=this.add.image(x,y,key).setDisplaySize(56,56).setDepth(50);
  this.app.refreshHUD();this.returnHome();this.highlightBin(true);this.app.effect('tap');this.message('ط§طھط´ط§ظ„طھ ط§ظ„ط£ظƒظ„ط©. ط§ظ„ط³ظ‡ظ… ظٹط±ط¬ظ‘ط¹ظ‡ط§ ظ„ظˆ ط¨ط§ظ„ط؛ظ„ط·.');
  this.tweens.add({targets:ghost,x:bin.left-shell.left+bin.width/2,y:bin.top-shell.top+30,displayWidth:6,displayHeight:6,alpha:0,duration:this.app.save.settings.reducedMotion?120:420,ease:'Sine.in',onComplete:()=>{ghost.destroy();this.deleting=false;this.highlightBin(false);}});
 }
 undoDeletion(){try{if(!canUndoRoomFood(this.app.save))return;const id=this.app.save.foodExperience.roomUndo.id;commitFoodChange(this.app,save=>undoRoomFood(save));const index=roomFoods(this.app.save).slice().reverse().findIndex(e=>e.id===id);this.page=Math.max(0,Math.floor(index/this.capacity));this.app.effect('chirp');this.app.refreshHUD();this.message('ط±ط¬ظ‘ط¹ظ†ط§ ط§ظ„ط£ظƒظ„ط©!');this.syncTargets();}catch(error){this.app.toast(error.message);}}
 focusFood(id){const i=this.entries.slice().reverse().findIndex(e=>e.id===id);if(i<0)return;this.page=Math.floor(i/this.capacity);this.refreshHistory();const node=this.nodes.find(n=>n.entry.id===id);if(node)this.interactFood(node);}
 stopFlight(){this.flightGeneration++;this.returnTimer?.remove();this.returnTimer=null;if(this.bird)this.tweens.killTweensOf(this.bird);}
 interactFood(node){
  if(!node?.image.scene||this.gesture.active?.moved||this.deleting)return;
  this.pet?.voice.stop();this.pet?.machine.end('food');
  this.stopFlight();const generation=this.flightGeneration,food=this.app.save.catalog.find(f=>f.id===node.entry.foodId),feeling=foodFeeling(food),time=this.time.now;
  this.instant={feeling,foodId:food.id,started:time,until:time+4200};
  const before={...this.app.save,diaryEntries:this.app.save.diaryEntries.filter(e=>e.id!==node.entry.id)};foodMagic(this,feedingReaction(before,food.id,{source:'recorded'}),node.x,node.y,{instant:true});
  this.message(feeling==='happy'?`ط§ظ„ط¹طµظپظˆط± ط¨ظٹظ„ط¹ط¨ ظ…ط¹ ${food.nameAr}!`:feeling==='unenthusiastic'?'ظ†ظ„ط¹ط¨ ط¨ظ‡ط¯ظˆط، ط´ظˆظٹط© ظٹط§ ظٹظˆط³ظپ.':`ط¥ظٹظ‡ ط¯ظ‡طں ${food.nameAr}!`);
  const direction=Math.sign(node.x-this.bird.x)||1,edge=155*this.home.scale,x=Math.max(edge,Math.min(this.scale.width-edge,node.x-direction*58)),y=Math.max(232+125*this.home.scale,Math.min(this.scale.height-200-95*this.home.scale,node.y+(feeling==='unenthusiastic'?30:15)));
  this.interaction={entryId:node.entry.id,foodId:food.id,phase:'flying',targetX:x,targetY:y};this.lookTarget=direction;
  const duration=this.app.save.settings.reducedMotion?200:Math.max(450,Math.min(850,Math.hypot(x-this.bird.x,y-this.bird.y)*2.8))+(feeling==='unenthusiastic'?180:0);
  this.tweens.add({targets:this.bird,x,y,duration,ease:'Sine.inOut',onComplete:()=>{if(generation!==this.flightGeneration)return;this.interaction.phase='hover';}});
  this.returnTimer=this.time.delayedCall(3300,()=>{if(generation===this.flightGeneration)this.returnHome();});
 }
 returnHome(){if(!this.bird?.scene||!this.home)return;this.stopFlight();this.interaction={phase:'returning'};this.lookTarget=0;this.tweens.add({targets:this.bird,x:this.home.x,y:this.home.y,duration:this.app.save.settings.reducedMotion?180:650,ease:'Sine.inOut',onComplete:()=>{this.interaction=null;}});}
 reactBird(){this.instant=null;const types=['chirp','curious','laugh','dance'],type=types[this.reactionIndex++%4];this.reaction={type,until:this.time.now+1600};this.app.effect('chirp');this.app.birdVoice({chirp:'birdHello',curious:'birdCurious',laugh:'birdLaugh',dance:'birdDance'}[type]);this.message('ط£ظ‡ظ„ظ‹ط§ ظٹط§ ظٹظˆط³ظپ! ظ†ظ„ط¹ط¨ ط³ظˆط§!');}
 arrival(){
  if(this.pet&&this.pet.room!=='tummy')return;
  if(this.arrivalBusy||!this.scene.isActive()||!this.nodes?.length)return;const experience=this.app.save.foodExperience||{},valid=new Set(this.entries.map(e=>e.id));experience.confirmedArrivalIds=(experience.confirmedArrivalIds||[]).filter(id=>valid.has(id));
  const id=experience.confirmedArrivalIds[0];if(!id)return;const entry=this.entries.find(e=>e.id===id);let node=this.nodes.find(n=>n.entry.id===id);
  if(!node){experience.confirmedArrivalIds.shift();this.app.saveNow();this.time.delayedCall(50,()=>this.arrival());return;}
  const generation=this.arrivalGeneration;this.arrivalBusy=true;this.currentArrivals.add(id);node.image.setPosition(this.scale.width*.72,224).setAlpha(.2);
  this.tweens.add({targets:node.image,x:node.x,y:node.y,alpha:1,duration:this.app.save.settings.reducedMotion?120:550,ease:'Sine.inOut',onComplete:()=>{
   if(generation!==this.arrivalGeneration)return;this.currentArrivals.delete(id);this.arrivalBusy=false;experience.confirmedArrivalIds=experience.confirmedArrivalIds.filter(x=>x!==id);experience.arrivalSeen=id;if(!experience.confirmedArrivalIds.length){experience.pendingDiscoveryGroups=[];if(experience.pendingCelebrationDay===entry.date){experience.bonusDay=entry.date;delete experience.pendingCelebrationDay;this.app.effect('celebrate');}}this.app.saveNow();document.getElementById('shell').dataset.foodArrival='settled';
   if(this.app.save.diaryEntries.some(e=>e.id===id&&e.foodId===entry.foodId))this.interactFood(node);
   if(experience.confirmedArrivalIds.length)this.time.delayedCall(4400,()=>this.arrival());
  }});
 }
 update(time,delta){
  if(!this.home)return;const calm=this.app.save.settings.reducedMotion,daily=this.app.birdState();if(this.instant&&time>=this.instant.until)this.instant=null;
  const instant=this.instant?{...this.instant,weight:Math.min(1,(this.instant.until-time)/600)}:null,reaction=this.reaction&&time<this.reaction.until?this.reaction.type:null;
  this.look+=((this.lookTarget||0)-this.look)*.12;
  const pose=this.birdAnimator.update(time,daily,{touch:!!reaction,flying:!!this.interaction&&this.interaction.phase!=='hover',reaction,peck:this.interaction?.phase==='hover'&&instant?.feeling==='happy',instant,lookDirection:this.look,...this.pet?.poseOptions(time)});
  if(!this.interaction&&this.pet?.room!=='tummy'){this.bird.setPosition(this.home.x,this.home.y);}else if(!this.interaction){const active=['happy','super'].includes(daily.state);this.bird.setPosition(this.home.x+pose.x*this.home.scale+(calm||!active?0:Math.sin(time*.0008)*6),this.home.y+pose.y*this.home.scale);}
  this.bird.angle=calm?0:this.interaction?.phase==='flying'?this.look*3:0;this.syncTargets();
  const shell=document.getElementById('shell');shell.dataset.birdInstant=instant?.feeling||'none';shell.dataset.birdFlight=JSON.stringify({x:this.bird.x,y:this.bird.y,phase:this.interaction?.phase||'idle',foodId:this.interaction?.foodId,targetX:this.interaction?.targetX,targetY:this.interaction?.targetY});
  for(const n of this.nodes){if(this.dragNode===n&&this.gesture.active?.moved||n.returning||this.currentArrivals.has(n.entry.id))continue;const p=digestionFraction(this.app.save,n.entry);n.image.setAlpha(1-p*.24).setDisplaySize(50-p*4,50-p*4);n.image.y=n.y+(calm?0:Math.sin(time*.002+n.slot)*2);}
  for(const mote of this.motes||[]){mote.image.visible=!calm;const t=(time*.000045+mote.phase)%1;mote.image.setPosition(this.scale.width*(.58+Math.sin(t*Math.PI*4)*.14),this.scale.height*(.24+t*.46));mote.image.alpha=.2+Math.sin(t*Math.PI)*.25;}
  this.pet?.update(time,delta);
 }
}
