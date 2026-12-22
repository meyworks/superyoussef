import {feedingReaction} from './bird-mood.js';
import {loadFoodAssets} from './scene-assets.js';
import Phaser from 'phaser';
import {FoodStation} from './gameplay-scenes.js';
import {kitchenZones} from './ui-layout.js';
import assets from './gameplay-assets.json';

export class RefinedFoodStation extends FoodStation{
 preload(){loadFoodAssets(this);}
 create(){this.mouthPose='rest';super.create();this.events.once('shutdown',()=>{delete document.getElementById('shell').dataset.dragging;delete document.getElementById('shell').dataset.mouthState;});}
 layout(){
  const w=this.scale.width,h=this.scale.height,l=kitchenZones(w,h,assets.fridgeAspect);
  if(this.background){const source=this.background.texture.getSourceImage(),s=Math.max(w/source.width,h/source.height);this.background.setPosition(w/2,h/2).setDisplaySize(source.width*s,source.height*s);}
  this.fridgeRect=l.fridge;this.pagerY=l.pagerY;const r=l.fridge;
  this.fridge.setPosition(r.x,r.y).setDisplaySize(r.width,r.height);
  this.doors[0].setPosition(r.x,r.y+r.height/2).setDisplaySize(r.width/2,r.height);this.doors[1].setPosition(r.x+r.width,r.y+r.height/2).setDisplaySize(r.width/2,r.height);this.doors.forEach(d=>d.setVisible(!this.opened));
  this.rig.layout({w,h,characterComposition:l.character});this.shadow.setPosition(l.character.x,l.character.baseline-1).setDisplaySize(w*.45,18);
  this.refreshFoods();this.syncTargets();
 }
 refreshFoods(){
  if(!this.fridgeRect)return;
  this.foodSprites.forEach(n=>{n.sprite?.destroy();n.base?.destroy();});this.foodSprites=[];
  const r=this.fridgeRect;
  (this.app.food.foods||[]).forEach((food,i)=>{
   const x=r.x+r.width*(i%2===0?.28:.65),shelfY=r.y+r.height*[.318,.63][Math.floor(i/2)],y=shelfY-28;
   const base=this.add.image(x,shelfY+1,'contact-shadow').setDisplaySize(39,8).setDepth(3).setAlpha(.2),sprite=this.add.image(x,y,`food-${food.id}`).setDisplaySize(56,56).setDepth(4);
   this.foodSprites.push({food,sprite,base,x,y});sprite.visible=this.opened;base.visible=this.opened;
  });this.syncTargets();
 }
 syncTargets(){
  const r=this.fridgeRect;if(!r)return;
  this.app.positionTarget('fridge-door-toggle',{x:r.x+10,y:r.y+4,width:r.width-20,height:Math.min(r.height*.72,this.pagerY-r.y-16)});const door=document.getElementById('fridge-door-toggle');if(door)door.hidden=this.opened||this.doorsBusy||this.feeding;const home=document.getElementById('food-home');if(home){home.setAttribute('aria-label',this.opened?'اقفل التلاجة':'افتح التلاجة');home.setAttribute('aria-expanded',this.opened);}
  for(const n of this.foodSprites){this.app.positionTarget(`food-${n.food.id}`,{x:n.x-28,y:n.y-28,width:56,height:56});const button=document.getElementById(`food-${n.food.id}`);if(button)button.hidden=!this.opened||this.doorsBusy||this.feeding||!n.sprite.scene;}
  for(const[id,x]of[['food-page-prev',6],['food-page-next',80]])this.app.positionTarget(id,{x,y:this.pagerY,width:56,height:56});
  for(const id of ['food-page-prev','food-page-next']){const b=document.getElementById(id);if(b)b.hidden=!this.opened||this.doorsBusy||this.feeding;}const label=document.getElementById('food-page-label');if(label)label.hidden=!this.opened;if(label)Object.assign(label.style,{left:'6px',top:`${this.pagerY+60}px`,width:'136px'});
 }
 setSelected(){} // Real foods remain physical shelf objects, without card panels.
 startDrag(id,x,y){
  this.cancelDrag();const node=this.foodSprites.find(n=>n.food.id===id);if(!node?.sprite.scene)return;
  this.drag={id,node,sprite:node.sprite,x,y,moved:false};node.base.alpha=0;node.sprite.setDepth(30).setDisplaySize(64,64);
  this.app.effect('tap');document.getElementById('shell').dataset.dragging=id;
 }
 moveDrag(x,y){
  if(!this.drag)return false;
  if(Math.hypot(x-this.drag.x,y-this.drag.y)>8)this.drag.moved=true;
  this.drag.sprite.setPosition(x,y);
  const m=this.mouthPoint(),distance=Math.hypot(x-m.x,y-m.y);this.setMouth(distance<110?'open':'rest');
  document.getElementById('shell').dataset.dragPosition=JSON.stringify({foodId:this.drag.id,x,y,distance});return this.drag.moved;
 }
 finishDrag(){
  if(!this.drag)return null;const drag=this.drag,m=this.mouthPoint();this.drag=null;
  delete document.getElementById('shell').dataset.dragging;
  return{...drag,hit:Math.hypot(drag.sprite.x-m.x,drag.sprite.y-m.y)<75,from:{x:drag.sprite.x,y:drag.sprite.y}};
 }
 returnFood(drop){
  this.setMouth('rest');if(!drop?.sprite?.scene)return;
  const done=()=>{if(drop.sprite.scene)drop.sprite.setPosition(drop.node.x,drop.node.y).setDisplaySize(56,56).setDepth(4);if(drop.node.base.scene)drop.node.base.alpha=.2;};
  if(this.app.save.settings.reducedMotion){done();return;}
  this.tweens.add({targets:drop.sprite,x:drop.node.x,y:drop.node.y,duration:220,ease:'Sine.out',onComplete:done});
 }
 cancelDrag(){if(this.drag){const drop=this.drag;this.drag=null;this.returnFood(drop);}if(this.chewMouth?.scene&&!this.feeding)this.setMouth('rest');const shell=document.getElementById('shell');if(shell)delete shell.dataset.dragging;}
 setMouth(pose){this.mouthPose=pose;const shell=document.getElementById('shell');if(shell)shell.dataset.mouthState=pose;this.drawMouth(pose);}
 drawMouth(pose){
  if(!this.chewMouth?.scene||!this.rig)return;
  if(pose==='rest'){this.chewMouth.visible=false;return;}
  const m=this.mouthPoint(),s=this.rig.composition.scale,open=pose==='open';
  this.chewMouth.setTexture(open?'game-mouth-open':'game-chew-mouth').setPosition(m.x,m.y+3*s).setDisplaySize(218*s,(open?136:128)*s).setVisible(true);
 }
 stage(name,text){super.stage(name,text);document.getElementById('hud').setAttribute('aria-busy',String(name!=='complete'));for(const b of document.querySelectorAll('#hud button')){if(name!=='complete'){if(!('busyPrevious' in b.dataset))b.dataset.busyPrevious=String(b.disabled);b.disabled=true;}else if('busyPrevious' in b.dataset){b.disabled=b.dataset.busyPrevious==='true';delete b.dataset.busyPrevious;}}}
 async feed(entry,drop){
  const node=drop?.node||this.foodSprites.find(n=>n.food.id===entry.foodId);if(!node?.sprite?.scene)return false;
  const reaction=feedingReaction(this.app.save,entry.foodId,{source:'recorded'});
  this.feeding=true;this.syncTargets();const calm=this.app.save.settings.reducedMotion,food=drop?.sprite||node.sprite;
  food.setDepth(30).setDisplaySize(60,60);node.base.alpha=0;
  const from={x:food.x,y:food.y};this.setMouth('open');this.stage('approach','يوسف جاهز!');this.app.voice.play('foodPlay');
  if(!await this.travel(food,()=>from,()=>this.mouthPoint(),calm?100:drop?.moved?270:600,calm?0:24))return false;
  this.stage('bite','لقمة يوسف');this.app.effect('tap');
  food.setCrop(0,0,food.frame.realWidth*.58,food.frame.realHeight);food.setDisplaySize(44,44);
  if(!await this.pause(calm?90:230))return false;
  food.visible=false;food.setCrop();this.app.effect('chew');this.stage('chew','نلعب مع يوسف');this.setMouth('chew');this.chewStarted=this.time.now;
  if(!await this.pause(calm?120:900))return false;
  this.setMouth('closed');this.app.effect('swallow');this.stage('swallow','رحلة سحرية');this.app.voice.play('swallow');
  food.setVisible(true).setDisplaySize(21,21).setAlpha(.85);
  const tummy=()=>{const m=this.rig.portal.getWorldTransformMatrix();return{x:m.tx,y:m.ty};};
  if(!calm)this.time.addEvent({delay:120,repeat:4,callback:()=>{if(food.scene)this.spark(food.x,food.y,2);}});
  if(!await this.travel(food,()=>this.mouthPoint(),tummy,calm?130:750,calm?0:9))return false;
  food.destroy();const t=tummy();this.spark(t.x,t.y,6);this.setMouth('rest');this.rig.birdReact(reaction);this.stage('bird',reaction.nextDaily.state==='low-energy'?'العصفور بيرتاح شوية':reaction.nextDaily.state==='recovering'?'النور بيرجع للعصفور':'العصفور بيلعب معاك');
  if(!await this.pause(calm?100:650))return false;
  this.feeding=false;this.stage('complete','يلا عالم العصفور!');return true;
 }
 spark(x,y,count){if(this.app.save.settings.reducedMotion)return;for(let i=0;i<count;i++){const star=this.add.image(x,y,'v2-star').setDisplaySize(6,6).setDepth(32);this.tweens.add({targets:star,x:x+(Math.random()-.5)*24,y:y-15-Math.random()*12,alpha:0,duration:400,onComplete:()=>star.destroy()});}}
 update(time){
  this.rig?.update(time);
  if(this.mouthPose==='chew')this.drawMouth(this.app.save.settings.reducedMotion?'closed':Math.floor((time-this.chewStarted)/150)%2?'open':'closed');else if(this.mouthPose!=='rest')this.drawMouth(this.mouthPose);
  if(!this.feeding)this.syncTargets();
 }
}
