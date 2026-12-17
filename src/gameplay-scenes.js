import {BirdAnimator} from './bird-animation.js';
import Phaser from 'phaser';
import {FramePetRenderer} from './frame-pet-renderer.js';
import {visibleFoods,digestionFraction,birdMood,newPowersForEntry,powerNames,todayEntries} from './food-domain.js';
import {powers} from './domain.js';
import assets from './gameplay-assets.json';
function background(scene,key,left=false){const im=scene.add.image(0,0,key),size=im.texture.getSourceImage(),scale=Math.max(scene.scale.width/size.width,scene.scale.height/size.height);im.setOrigin(left?0:.5,.5).setPosition(left?0:scene.scale.width/2,scene.scale.height/2).setDisplaySize(size.width*scale,size.height*scale);return im;}
function sparks(scene,x,y,count=5){if(scene.app.save.settings.reducedMotion)return;for(let i=0;i<count;i++){const star=scene.add.image(x,y,'v2-star').setDisplaySize(9+Math.random()*6,9+Math.random()*6).setDepth(25);scene.tweens.add({targets:star,x:x+Math.cos(i/count*Math.PI*2)*30,y:y+Math.sin(i/count*Math.PI*2)*30-12,alpha:0,angle:50,duration:650,onComplete:()=>star.destroy()});}}
export class FoodStation extends Phaser.Scene{
 constructor(){super('FoodStation');}
 create(){
  this.app=this.game.registry.get('app');this.opened=false;this.doorsBusy=false;this.foodSprites=[];this.selected=null;this.feeding=false;
  this.background=background(this,'game-kitchen');
  this.fridge=this.add.image(0,0,'game-fridge-open').setOrigin(0).setDepth(2);
  this.doors=[this.add.image(0,0,'game-door-left').setOrigin(0,.5).setDepth(6),this.add.image(0,0,'game-door-right').setOrigin(1,.5).setDepth(6)];
  this.shadow=this.add.image(0,0,'contact-shadow').setDepth(7).setAlpha(.45);
  this.rig=new FramePetRenderer(this);
  this.chewMouth=this.add.image(0,0,'game-chew-mouth').setDepth(12).setVisible(false);
  this.layout();this.scale.on('resize',this.layout,this);this.app.emitState('fridge','closed');
  this.app.sceneReady(this.scene.key);
  this.events.once('shutdown',()=>{this.scale.off('resize',this.layout,this);this.cancelDrag();this.rig.destroy();this.rig=null;delete document.getElementById('shell').dataset.feeding;});
 }
 layout(){
  const w=this.scale.width,h=this.scale.height;
  if(this.background){this.background.destroy();this.background=background(this,'game-kitchen').setDepth(0);}
  const fridgeW=w*.61,fridgeH=fridgeW*assets.fridgeAspect;
  this.fridgeRect={x:4,y:Math.max(175,h*.225),width:fridgeW,height:fridgeH};const r=this.fridgeRect;
  this.fridge.setPosition(r.x,r.y).setDisplaySize(r.width,r.height);
  this.doors[0].setPosition(r.x,r.y+r.height/2).setDisplaySize(r.width/2,r.height);this.doors[1].setPosition(r.x+r.width,r.y+r.height/2).setDisplaySize(r.width/2,r.height);
  this.doors.forEach(d=>d.setVisible(!this.opened));
  const scale=Math.min(h*.49,w*1.02)/1480,baseline=Math.min(h-282,h*.68),x=w*.77;
  this.rig.layout({w,h,characterComposition:{x,baseline,scale,left:x-512*scale,top:baseline-1510*scale}});
  this.shadow.setPosition(x,baseline-1).setDisplaySize(w*.32,15);
  this.refreshFoods();this.syncTargets();
 }
 syncTargets(){const r=this.fridgeRect;if(!r)return;this.app.positionTarget('fridge-door-toggle',r);this.foodSprites.forEach(({food,base,x,y},i)=>{this.app.positionTarget(`food-${food.id}`,{x:x-28,y:y-30,width:56,height:58});const b=document.getElementById(`food-${food.id}`);if(b)b.hidden=!this.opened||this.doorsBusy||this.feeding;});}
 refreshFoods(){
  if(!this.fridgeRect)return;this.foodSprites.forEach(o=>{o.sprite.destroy();o.base.destroy();});this.foodSprites=[];
  const r=this.fridgeRect;
  (this.app.food.foods||[]).forEach((food,i)=>{const x=r.x+r.width*(i%2===0?.30:.70),y=r.y+r.height*(.255+Math.floor(i/2)*.17),base=this.add.image(x,y+6,'game-ui-button').setDisplaySize(54,54).setDepth(3).setAlpha(.14),sprite=this.add.image(x,y,`food-${food.id}`).setDisplaySize(46,46).setDepth(4);this.foodSprites.push({food,sprite,base,x,y});});
  this.foodSprites.forEach(o=>{o.sprite.visible=this.opened;o.base.visible=this.opened;});this.syncTargets();
 }
 setSelected(id){this.selected=id;for(const o of this.foodSprites)o.base.setAlpha(o.food.id===id?.85:.14);}
 toggleDoors(){
  if(this.doorsBusy||this.feeding)return;this.doorsBusy=true;const next=!this.opened;this.app.emitState('fridge',next?'opening':'closing');this.app.effect('tap');this.syncTargets();
  const duration=this.app.save.settings.reducedMotion?0:550;
  this.doors.forEach((door,i)=>{door.visible=true;const scale=(this.fridgeRect.width/2)/door.width;if(next)door.scaleX=scale;else door.scaleX=scale*.05;this.tweens.add({targets:door,scaleX:scale*(next?.05:1),alpha:next?0:1,duration,ease:'Sine.inOut'});});
  this.time.delayedCall(duration,()=>{this.opened=next;this.doorsBusy=false;this.doors.forEach(d=>d.visible=!next);this.foodSprites.forEach(o=>{o.sprite.visible=next;o.base.visible=next;});this.app.emitState('fridge',next?'open':'closed');this.syncTargets();});
 }
 startDrag(id,x,y){this.cancelDrag();this.drag={id,x,y,moved:false,sprite:this.add.image(x,y,`food-${id}`).setDisplaySize(65,65).setDepth(30)};this.setSelected(id);}
 moveDrag(x,y){if(!this.drag)return false;if(Math.hypot(x-this.drag.x,y-this.drag.y)>8)this.drag.moved=true;this.drag.sprite.setPosition(x,y);return this.drag.moved;}
 mouthPoint(){const c=this.rig.composition;return{x:c.left+530*c.scale,y:c.top+350*c.scale};}
 finishDrag(){if(!this.drag)return false;const m=this.mouthPoint(),hit=Math.hypot(this.drag.sprite.x-m.x,this.drag.sprite.y-m.y)<60;this.cancelDrag();return hit;}
 cancelDrag(){this.drag?.sprite.destroy();this.drag=null;}
 pause(ms){return new Promise(resolve=>{this.time.delayedCall(ms,()=>resolve(true));this.events.once('shutdown',()=>resolve(false));});}
 async travel(sprite,from,to,duration,arc=20){if(this.app.save.settings.reducedMotion){const p=to();sprite.setPosition(p.x,p.y);return this.pause(duration);}let active=true;await new Promise(resolve=>{const value={t:0};this.tweens.add({targets:value,t:1,duration,ease:'Sine.inOut',onUpdate:()=>{const a=from(),b=to(),t=value.t;sprite.setPosition(Phaser.Math.Linear(a.x,b.x,t),Phaser.Math.Linear(a.y,b.y,t)-Math.sin(t*Math.PI)*arc);},onComplete:resolve});this.events.once('shutdown',()=>{active=false;resolve();});});return active;}
 stage(name,text){document.getElementById('shell').dataset.feeding=name;const node=document.querySelector('.kitchen-caption');if(node)node.textContent=text;this.app.emitState('feeding',name);}
 async feed(entry){
  this.feeding=true;this.syncTargets();const calm=this.app.save.settings.reducedMotion,m=this.mouthPoint(),c=this.rig.composition;
  const item=this.foodSprites.find(o=>o.food.id===entry.foodId),from={x:item?.x||this.fridge.x+80,y:item?.y||this.fridge.y+100};
  const food=this.add.image(from.x,from.y,`food-${entry.foodId}`).setDisplaySize(48,48).setDepth(28);
  this.stage('travel','رايح ليوسف');this.app.voice.play('foodTravel');
  if(!await this.travel(food,()=>from,()=>this.mouthPoint(),calm?120:700,calm?0:22))return;
  this.stage('chew','يوسف بيمضغ');this.app.effect('tap');food.setVisible(false);
  this.chewMouth.setPosition(m.x,m.y+2*c.scale).setDisplaySize(130*c.scale,78*c.scale).setVisible(!calm);
  if(!calm)this.chewing=this.time.addEvent({delay:130,repeat:4,callback:()=>{this.chewMouth.visible=!this.chewMouth.visible;this.chewMouth.y=m.y+(this.chewMouth.visible?3:0)*c.scale;}});
  if(!await this.pause(calm?120:750))return;
  this.chewing?.remove();this.chewMouth.visible=false;
  this.stage('swallow','رحلة سحرية للعصفور');this.app.voice.play('swallow');food.setVisible(true).setDisplaySize(19,19).setAlpha(.9);
  const tummy=()=>{const p=this.rig.portal.getWorldTransformMatrix();return{x:p.tx,y:p.ty};};
  if(!await this.travel(food,()=>this.mouthPoint(),tummy,calm?150:800,calm?0:7))return;
  const t=tummy();sparks(this,t.x,t.y,7);food.destroy();this.rig.birdReact();if(!await this.pause(calm?80:320))return;
  this.stage('complete','وصل لعالم العصفور');this.feeding=false;
 }
 update(time){this.rig?.update(time);if(this.feeding&&this.chewMouth.visible){const m=this.mouthPoint();this.chewMouth.x=m.x;}if(!this.feeding)this.syncTargets();}
}
export class TummyWorld extends Phaser.Scene{
 constructor(){super('TummyWorld');}
 create(){
  this.app=this.game.registry.get('app');this.nodes=[];this.page=0;this.reactingUntil=0;this.celebratingUntil=0;
  this.background=background(this,'game-tummy-world',true);
  this.bird=this.add.container().setDepth(6);
  this.leftWing=this.add.image(-59,12,'v2-wing-left').setOrigin(.85,.65).setDisplaySize(98,108);this.rightWing=this.add.image(59,12,'v2-wing-right').setOrigin(.15,.65).setDisplaySize(98,108);
  this.body=this.add.image(0,0,'rig-bird-body-idle').setDisplaySize(180,198);this.head=this.add.image(0,20,'rig-bird-head-idle').setOrigin(.5,.61).setDisplaySize(180,198);this.sleep=this.add.image(0,0,'v2-bird-sleep').setDisplaySize(190,130).setVisible(false);
  this.bird.add([this.leftWing,this.rightWing,this.body,this.head,this.sleep]);this.birdAnimator=new BirdAnimator(this,{root:this.bird,left:this.leftWing,right:this.rightWing,body:this.body,head:this.head,sleep:this.sleep});this.nextBlink=this.time.now+2400;
  this.layout();this.scale.on('resize',this.layout,this);this.app.sceneReady(this.scene.key);
  this.time.delayedCall(300,()=>this.arrival());
  const button=document.getElementById('tummy-bird-tap');if(button)button.onclick=()=>this.reactBird();
  this.events.once('shutdown',()=>{this.scale.off('resize',this.layout,this);});
 }
 layout(){if(this.background){this.background.destroy();this.background=background(this,'game-tummy-world',true).setDepth(0);}const w=this.scale.width,h=this.scale.height;this.bird.setPosition(w*.27,h*.515).setScale(w/390*.65);this.refreshHistory();this.syncTargets();}
 slots(){const w=this.scale.width,h=this.scale.height;return[[.92,.35],[.78,.46],[.92,.46],[.62,.57],[.77,.57],[.92,.57]].map(([x,y])=>({x:x*w,y:y*h}));}
 refreshHistory(){
  this.nodes.forEach(n=>{this.tweens.killTweensOf(n.image);n.image.destroy();});this.nodes=[];this.entries=visibleFoods(this.app.save);this.page=Math.max(0,Math.min(this.page,Math.ceil(this.entries.length/6)-1));
  const items=this.entries.slice().reverse().slice(this.page*6,this.page*6+6),slots=this.slots(),target=document.getElementById('tummy-food-targets');if(target)target.replaceChildren();
  items.forEach((entry,i)=>{const p=slots[i],image=this.add.image(p.x,p.y,`food-${entry.foodId}`).setDisplaySize(48,48).setDepth(5);this.nodes.push({entry,image,x:p.x,y:p.y,slot:i});if(target){const button=document.createElement('button');button.id=`tummy-entry-${entry.id}`;button.className='world-target tummy-food-hit';button.setAttribute('aria-label',this.app.save.catalog.find(f=>f.id===entry.foodId).nameAr);button.onclick=()=>{this.reactBird();sparks(this,image.x,image.y);this.message(this.app.save.catalog.find(f=>f.id===entry.foodId).nameAr);};target.append(button);}});
  if(target&&this.entries.length>6){const pager=document.createElement('div');pager.className='tummy-food-pager';for(const[delta,name]of[[-1,'الأحدث'],[1,'الأقدم']]){const b=document.createElement('button');b.innerHTML=this.app.food.icon('undo')+`<span>${name}</span>`;b.disabled=delta<0?this.page===0:(this.page+1)*6>=this.entries.length;b.onclick=()=>{this.page+=delta;this.refreshHistory();};pager.append(b);}target.append(pager);}
  this.syncTargets();
 }
 syncTargets(){const w=this.scale.width,h=this.scale.height;this.app.positionTarget('tummy-bird-tap',{x:w*.06,y:h*.38,width:w*.39,height:h*.24});this.nodes.forEach(n=>this.app.positionTarget(`tummy-entry-${n.entry.id}`,{x:n.x-25,y:n.y-25,width:50,height:50}));const button=document.getElementById('tummy-bird-tap');if(button)button.onclick=()=>this.reactBird();}
 message(text){const n=document.getElementById('tummy-reaction');if(n)n.textContent=text;}
 reactBird(){this.reactingUntil=this.time.now+1700;this.app.effect('chirp');this.app.voice.play('birdHello');this.message('أهلًا يا يوسف!');sparks(this,this.bird.x,this.bird.y-40);}
 arrival(){
  const entry=todayEntries(this.app.save).find(e=>e.id===this.app.save.foodExperience?.lastEntryId&&e.confirmed);
  if(!entry||this.app.save.foodExperience?.arrivalSeen===entry.id)return;
  const node=this.nodes.find(n=>n.entry.id===entry.id);if(node&&!this.app.save.settings.reducedMotion){node.image.setPosition(this.scale.width*.55,160).setAlpha(0);this.tweens.add({targets:node.image,x:node.x,y:node.y,alpha:1,duration:650,ease:'Sine.inOut'});}
  this.reactingUntil=this.time.now+2300;this.app.effect('chirp');const discovered=newPowersForEntry(this.app.save,entry),before=powers({...this.app.save,diaryEntries:this.app.save.diaryEntries.filter(e=>e.id!==entry.id)},entry.date),bonus=powers(this.app.save,entry.date).celebrate&&!before.celebrate&&this.app.save.foodExperience?.bonusDay!==entry.date;
  this.time.delayedCall(this.app.save.settings.reducedMotion?0:700,()=>{
   this.app.save.foodExperience={...this.app.save.foodExperience,arrivalSeen:entry.id};
   if(bonus)this.app.save.foodExperience.bonusDay=entry.date;
   this.app.saveNow();this.app.refreshHUD();
   this.message((discovered.length?`يوسف اكتشف ${discovered.map(g=>powerNames[g]).join(' و ')}!`:'وصل الأكل لعالم العصفور!')+(bonus?' احتفال البطل جاهز!':''));
   if(discovered.length){
    this.celebratingUntil=this.time.now+2200;this.app.voice.play('power');
    for(const g of discovered){const button=document.querySelector(`[data-power="${g}"]`);if(button&&!this.app.save.settings.reducedMotion)button.animate([{transform:'scale(1)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],{duration:650});}
    sparks(this,this.scale.width*.65,this.scale.height*.44,12);
   }
   if(bonus){this.app.effect('celebrate');this.app.voice.play('celebrate');this.celebratingUntil=this.time.now+3000;sparks(this,this.scale.width*.45,this.scale.height*.37,20);}
   document.getElementById('shell').dataset.powerDiscovery=discovered.join(',')||'none';document.getElementById('shell').dataset.targetCelebration=String(bonus);
  });
 }
 update(time){
  const calm=this.app.save.settings.reducedMotion,mood=birdMood(this.app.save,{reacting:time<this.reactingUntil,celebrating:time<this.celebratingUntil});this.app.emitState('tummyBird',mood);
  const sleeping=mood==='sleepy';this.sleep.visible=sleeping;for(const part of[this.body,this.head,this.leftWing,this.rightWing])part.visible=!sleeping;
  if(time>this.nextBlink){this.blinkUntil=time+170;this.nextBlink=time+3000;}
  this.head.setTexture(time<this.blinkUntil?'rig-bird-head-blink':'rig-bird-head-idle');const happy=mood==='happy'||mood==='celebrating';
  this.leftWing.angle=calm?0:-8+Math.sin(time*(happy?.014:.003))*(happy?27:5);this.rightWing.angle=-this.leftWing.angle;
  this.head.angle=calm?0:Math.sin(time*.002)*(happy?3:1);this.bird.y=this.scale.height*.515+(calm||sleeping?0:Math.sin(time*.0025)*2);
  let expired=false;this.nodes.forEach((n,i)=>{const progress=digestionFraction(this.app.save,n.entry);if(progress>=1){expired=true;return;}n.image.setAlpha(1-progress*.8).setDisplaySize(48*(1-progress*.25),48*(1-progress*.25));n.image.y=n.y+(calm?0:Math.sin(time*.002+i)*2);});if(expired)this.refreshHistory();
  if(!this.lastRefresh||time-this.lastRefresh>15000){this.lastRefresh=time;const previous=this.entries?.length||0;if(visibleFoods(this.app.save).length!==previous)this.refreshHistory();}
 }
}
