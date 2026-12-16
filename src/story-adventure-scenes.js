import {DinosaurIsland,IslandReward} from './adventure-scenes.js';
import {FramePetRenderer} from './frame-pet-renderer.js';
import {storyState,rememberBeat,greetFriend,useStoryPower,chapterAt,storyBeats} from './adventure-story.js';
import {checkpointRun,releaseKnot,finishRun} from './adventure-domain.js';
import {powerNames} from './food-domain.js';

function stars(scene,x,y,count=8){if(scene.app.save.settings.reducedMotion)return;for(let i=0;i<count;i++){const p=scene.add.image(x,y,'v2-star').setDisplaySize(7,7).setDepth(40);scene.tweens.add({targets:p,x:x+Math.cos(i/count*6.28)*44,y:y+Math.sin(i/count*6.28)*36,alpha:0,duration:750,onComplete:()=>p.destroy()});}}
export class StoryDinosaurIsland extends DinosaurIsland{
 create(){
  super.create();this.story=storyState(this.run);this.storyActive=null;this.transferring=false;this.powerIndex=0;this.birdTask=null;this.lastBirdPoint=0;this.friendNodes=[];this.vinePull=null;
  this.friendly.visible=false;
  for(const[id,x,key]of[['hello',650,'ad-dino-idle'],['guide',2140,'ad-baby'],['bank',3140,'ad-dino-idle'],['tracks',6500,'ad-baby']]){
   const p=this.platforms.find(p=>x*this.factor>=p.x&&x*this.factor<=p.x+p.width),y=p?.y||this.groundY;
   const image=this.add.image(x*this.factor,y+6*this.factor,key).setOrigin(.5,.94).setDisplaySize(115*this.factor,115*this.factor).setDepth(17);
   this.friendNodes.push({id,x:x*this.factor,y:y+6*this.factor,image,key,happyUntil:0});
  }
  const original=this.bird.update.bind(this.bird);this.bird.update=(time,x,y,scale,calm)=>{
   const task=this.birdTask;if(task&&time<task.until&&!this.paused){const t=Math.min(1,(time-task.started)/500),back=Math.max(0,(time-(task.until-500))/500),mix=Math.min(t,1-back);x+=(task.x-x)*mix;y+=(task.y-y)*mix;this.app.emitState('storyBird',task.kind);}else this.app.emitState('storyBird','following');original(time,x,y,scale,calm);
  };
  this.vines.visible=false;const im=this.vines.texture.getSourceImage();this.vineLayers=[0,1,2].map(i=>this.add.image(this.vines.x,this.vines.y,'ad-vines').setOrigin(.5,1).setDisplaySize(this.vines.displayWidth,this.vines.displayHeight).setCrop(i*im.width/3,0,im.width/3+1,im.height).setDepth(22).setVisible(!this.run.knots.includes(i)));
  this.beacon=this.add.image(0,0,'ad-assist').setDisplaySize(30*this.factor,30*this.factor).setDepth(23).setVisible(false);
  this.time.delayedCall(350,()=>{if(!this.rescuing&&this.actor.x<800*this.factor&&!this.story.beats.includes('welcome'))this.showBeat('welcome');});
  this.events.once('shutdown',()=>{document.getElementById('friend-targets')?.replaceChildren();delete document.getElementById('shell').dataset.storyChapter;delete document.getElementById('shell').dataset.storyBeat;});
 }
 showBeat(id){
  if(this.storyActive||this.paused||this.transferring||this.story.beats.includes(id))return;
  const beat=storyBeats[id];this.storyActive=id;document.getElementById('shell').dataset.storyBeat=id;
  this.app.modal(beat.title,`<img class="story-moment-art" src="${this.app.asset(`adventure/${beat.art}.webp`)}" alt=""><p>${beat.text}</p><button id="story-continue" class="adventure-button story-next"><img alt="" src="${this.app.asset('overhaul/icon-play.png')}"><span>${beat.action}</span></button>`,el=>{
   el.querySelector('#story-continue').onclick=()=>{if(id==='friend')this.greet('guide');this.app.closeModal();};
  },false,()=>{rememberBeat(this.run,id);this.app.saveNow();this.storyActive=null;delete document.getElementById('shell').dataset.storyBeat;if(id==='rescue')this.pointAtVine();else if(id==='river')this.pointLanding();});
  this.app.voice.play(beat.voice);
 }
 pointBird(x,y,kind='guiding',duration=2200){this.birdTask={x,y,kind,started:this.time.now,until:this.time.now+duration};}
 pointLanding(){const next=this.platforms.find(p=>p.x>this.actor.x+40*this.factor);if(!next)return;this.pointBird(next.x+Math.min(90*this.factor,next.width*.35),next.top-60*this.factor,'landing');this.beacon.setPosition(next.x+60*this.factor,next.top-22*this.factor).setVisible(!this.app.save.settings.reducedMotion);this.beaconUntil=this.time.now+2200;}
 greet(id){const n=this.friendNodes.find(f=>f.id===id);if(!n)return;greetFriend(this.run,id);n.happyUntil=this.time.now+3000;this.pointBird(n.x-28*this.factor,n.y-115*this.factor,'greeting');this.app.effect('chirp');this.app.voice.play('storyHello');this.hint('الديناصور فرحان بيك يا يوسف!');stars(this,n.x,n.y-65*this.factor);this.app.saveNow();}
 syncFriends(){
  const root=document.getElementById('friend-targets');if(!root)return;
  for(const n of this.friendNodes){let button=document.getElementById(`friend-${n.id}`);if(!button){button=document.createElement('button');button.id=`friend-${n.id}`;button.className='world-target story-friend';button.setAttribute('aria-label','سلّم على الديناصور');button.onclick=()=>this.greet(n.id);root.append(button);}const x=n.x-this.cameras.main.scrollX;button.hidden=this.rescuing||x-45*this.factor<12||x+45*this.factor>this.scale.width-12;this.app.positionTarget(button.id,{x:x-45*this.factor,y:n.y-110*this.factor,width:90*this.factor,height:112*this.factor});}
 }
 requestAssist(){if(this.rescuing){this.pointAtVine();this.app.voice.play('storyVines');return;}super.requestAssist();this.pointLanding();}
 returnToCheckpoint(){if(this.shieldReady){this.shieldReady=false;const p=this.platforms.filter(p=>p.x<=this.actor.x).at(-1);if(p){this.actor.body.reset(p.x+55*this.factor,p.top-70*this.factor);this.actor.body.setVelocity(0,0);this.pointBird(this.actor.x,this.actor.y-70*this.factor,'shield');this.hint('الدرع السحري ساعدنا! نكمل سوا.');return;}}super.returnToCheckpoint();this.pointBird(this.actor.x,this.actor.y-65*this.factor,'rescuing',1500);}
 useAbility(){
  if(this.paused||this.transferring||!this.powerGroups.length)return;
  const group=this.rescuing&&this.powerGroups.includes('protein')?'protein':this.powerGroups[this.powerIndex++%this.powerGroups.length];if(!useStoryPower(this.run,this.powerGroups,group))return;
  this.powerBurst(group);this.app.effect('chirp');this.hint(`${powerNames[group]}! مساعدة زيادة للّعب.`);
  if(group==='fruit')this.magnetUntil=this.time.now+10000;
  if(group==='vegetables')this.shieldReady=true;
  if(group==='grains')this.speedUntil=this.time.now+8000;
  if(group==='dairy')this.bigJumpReady=true;
  if(group==='water')this.glideUntil=this.time.now+8000;
  if(group==='protein'){if(this.rescuing){const index=[0,1,2].find(i=>!this.run.knots.includes(i));if(index!=null)this.release(index);}else this.requestAssist();}
  this.app.saveNow();
 }
 jump(direction){super.jump(direction);if(this.bigJumpReady){this.actor.body.setVelocityY(-660*this.factor);this.bigJumpReady=false;}if(this.actor.x>3200*this.factor)this.pointLanding();}
 enterRescue(){
  super.enterRescue();if(this.vineLayers)for(let i=0;i<3;i++)this.vineLayers[i].visible=!this.run.knots.includes(i);
  if(this.story&&!this.story.beats.includes('rescue'))this.time.delayedCall(250,()=>this.showBeat('rescue'));this.pointAtVine();
 }
 pointAtVine(){const i=[0,1,2].find(i=>!this.run.knots.includes(i));if(i==null)return;const p=this.knots[i];this.pointBird(p.x-30*this.factor,p.y+8*this.factor,'untangling',3000);this.hint(`نفتح الكرمات: ${this.run.knots.length} / 3 — اسحب النجمة أو المسها.`);}
 syncRescue(){
  super.syncRescue();if(!this.rescuing||!this.vineLayers)return;
  for(let i=0;i<3;i++){const button=document.getElementById(`rescue-knot-${i}`);if(!button)continue;
   button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);this.vinePull={index:i,x:e.clientX,y:e.clientY};this.pointBird(this.knots[i].x,this.knots[i].y,'untangling');};
   button.onpointermove=e=>{if(this.vinePull?.index!==i)return;const d=Math.hypot(e.clientX-this.vinePull.x,e.clientY-this.vinePull.y);button.style.transform=`translateY(${Math.min(18,d*.25)}px)`;if(d>42){this.vinePull=null;this.release(i);}};
   button.onpointerup=()=>{if(this.vinePull?.index===i){this.vinePull=null;this.release(i);}};button.onpointercancel=()=>{this.vinePull=null;button.style.transform='';};
  }
 }
 release(index){
  if(!this.rescuing||this.paused||this.run.knots.includes(index))return;const done=releaseKnot(this.app.save,index),layer=this.vineLayers[index];
  this.app.effect('chirp');stars(this,this.knots[index].x,this.knots[index].y);this.dino.setTexture('ad-dino-happy');
  this.tweens.add({targets:layer,alpha:0,y:layer.y-40*this.factor,x:layer.x+(index-1)*25*this.factor,duration:this.app.save.settings.reducedMotion?0:600,onComplete:()=>layer.visible=false});this.syncRescue();
  if(done&&!this.rescueFinishing){this.rescueFinishing=true;rememberBeat(this.run,'rescued');finishRun(this.app.save);this.app.effect('celebrate');this.hint('صاحبنا حر! يلا نحتفل سوا!');this.pointBird(this.dino.x-30*this.factor,this.dino.y-130*this.factor,'celebrating');this.time.delayedCall(2200,()=>this.app.navigate('Reward'));}else this.pointAtVine();this.app.saveNow();
 }
 transferToRescue(){
  if(this.transferring||this.rescuing||this.paused)return;const transferMs=this.app.save.settings.voice&&this.app.save.settings.audio?6000:this.app.save.settings.reducedMotion?300:3000;this.transferring=true;this.inputState={};this.jumpBuffer=0;this.actor.body.setVelocity(0,0);this.actor.body.setAllowGravity(false);this.hint('العصفور لقى صاحبنا! نتبع النور.');this.app.voice.play('storyFollow');this.pointBird(this.actor.x+110*this.factor,this.actor.y-100*this.factor,'leading',transferMs+600);
  stars(this,this.actor.x,this.actor.y-50*this.factor,12);
  if(!this.app.save.settings.reducedMotion)this.time.delayedCall(transferMs-260,()=>this.cameras.main.fadeOut(260,22,43,68));
  this.time.delayedCall(transferMs,()=>{checkpointRun(this.app.save,5);this.story.transferred=true;this.app.saveNow();this.actor.body.reset(10000*this.factor,this.groundY-70*this.factor);this.actor.body.setAllowGravity(true);this.transferring=false;this.enterRescue();if(!this.app.save.settings.reducedMotion)this.cameras.main.fadeIn(350,22,43,68);});
 }
 update(time,delta){
  if(!this.actor?.body)return;
  if(this.app.save.settings.autoRun&&!this.paused&&!this.storyActive&&!this.rescuing&&!this.transferring)this.inputState.right=true;
  if(this.transferring)this.actor.body.setVelocity(0,0);
  super.update(time,delta);if(this.transferring)this.actor.body.setVelocity(0,0);if(!this.story)return;
  const x=this.actor.x/this.factor,calm=this.app.save.settings.reducedMotion;
  if(!this.paused&&!this.rescuing&&!this.transferring){
   if(x>1850&&x<2500&&!this.story.beats.includes('friend'))this.showBeat('friend');
   else if(x>3250&&x<3600&&!this.story.beats.includes('river'))this.showBeat('river');
   else if(x>6150&&x<6900&&!this.story.beats.includes('tracks'))this.showBeat('tracks');
   else if(x>=7200&&this.actor.body.blocked.down)this.transferToRescue();
   if(time<this.speedUntil&&this.actor.body.blocked.down)this.actor.body.velocity.x*=1.2;
   this.actor.body.setGravityY((time<this.glideUntil?1400:1600)*this.factor);
   if(time<this.magnetUntil)for(const n of this.starNodes)if(n.image.visible&&Math.hypot(this.actor.x-n.x,this.actor.y-n.image.y)<180*this.factor){n.image.x+=(this.actor.x-n.image.x)*.12;n.image.y+=(this.actor.y-n.image.y)*.12;n.x=n.image.x;n.y=n.image.y;}
  }
  if(this.beacon)this.beacon.visible=!calm&&!this.paused&&time<this.beaconUntil;
  for(const n of this.friendNodes){const close=Math.abs(this.actor.x-n.x)<200*this.factor,joy=close||time<n.happyUntil;n.image.setTexture(joy&&time%2500<1100?'ad-dino-happy':n.key);n.image.y=n.y+(calm||this.paused?0:Math.sin(time*.002+n.x)*1.3*this.factor);n.image.flipX=this.actor.x<n.x?false:true;}
  this.syncFriends();const chapter=chapterAt(x),shell=document.getElementById('shell');shell.dataset.storyChapter=chapter;
  for(const n of document.querySelectorAll('[data-chapter]'))n.setAttribute('aria-current',String(n.dataset.chapter===chapter));
  const label=document.getElementById('adventure-section');if(label)label.textContent={jungle:'١ · نستكشف الغابة',river:'٢ · نعبر النهر',rescue:'٣ · نساعد صاحبنا'}[chapter];
  const power=document.getElementById('island-power');if(power){power.hidden=!this.powerGroups.length;const g=this.rescuing&&this.powerGroups.includes('protein')?'protein':this.powerGroups[this.powerIndex%this.powerGroups.length];if(g){power.querySelector('span').textContent=powerNames[g];power.querySelector('img').src=this.app.asset(`gameplay/ui/${g}.webp`);}}
 }
}
export class StoryIslandReward extends IslandReward{
 create(){
  super.create();const w=this.scale.width,h=this.scale.height,compact=h<700,baseline=h*(compact?.625:.59),eggY=compact?h*.247-6:h*.255,figureW=Math.min(w,(baseline-eggY-14)/(1510*.49/1480+(compact?.15:.19))),eggSize=figureW*(compact?.30:.38);this.egg.setPosition(w*.5,eggY).setDisplaySize(eggSize,eggSize);this.glow.setPosition(w*.5,eggY).setDisplaySize(w*.65,w*.65);
  this.add.image(w*.5,baseline,'ad-ground').setOrigin(.5,0).setDisplaySize(w*.89,compact?35:45).setDepth(5);for(const x of[w*.26,w*.77])this.add.image(x,baseline+2,'contact-shadow').setDisplaySize(w*.20,10).setDepth(6).setAlpha(.4);
  this.happyDino=this.add.image(w*.77,baseline,'ad-dino-happy').setOrigin(.5,.94).setDisplaySize(figureW*.39,figureW*.39).setDepth(18);
  this.winner=new FramePetRenderer(this);const scale=figureW*.49/1480,x=w*.26;this.winner.layout({w,h,characterComposition:{x,baseline,scale,left:x-512*scale,top:baseline-1510*scale}});this.winner.bird.visible=false;this.winner.react('celebrate');this.partyUntil=this.time.now+4500;
  this.app.emitState('storyChapter','celebration');this.app.voice.play('storyParty');this.syncParty();this.events.once('shutdown',()=>this.winner.destroy());
 }
 syncParty(){const c=this.winner?.composition;if(!c)return;this.app.positionTarget('reward-egg-tap',{x:this.egg.x-this.egg.displayWidth/2,y:this.egg.y-this.egg.displayHeight/2,width:this.egg.displayWidth,height:this.egg.displayHeight});this.app.positionTarget('reward-hero-tap',{x:c.left,y:c.top,width:1024*c.scale,height:1536*c.scale});this.app.positionTarget('reward-dino-tap',{x:this.happyDino.x-this.happyDino.displayWidth/2,y:this.happyDino.y-this.happyDino.displayHeight*.94,width:this.happyDino.displayWidth,height:this.happyDino.displayHeight});}
 party(){this.winner.react('celebrate');this.partyUntil=this.time.now+4000;stars(this,this.egg.x,this.egg.y,14);this.app.effect('celebrate');this.app.voice.play('storyParty');const s=storyState(this.app.save.adventureProgress.session);s.celebrationTaps=(s.celebrationTaps||0)+1;this.app.saveNow();}
 update(time){super.update(time);if(!this.winner)return;this.winner.update(time);this.winner.bird.visible=false;const calm=this.app.save.settings.reducedMotion,party=time<this.partyUntil;this.happyDino.setTexture(party&&time%1600<1100?'ad-dino-happy':'ad-dino-idle');this.bird.update(time,this.scale.width*.5+(calm?0:Math.sin(time*.002)*22),this.scale.height*.45,this.scale.width/390*.26,calm);if(party&&!calm&&(!this.lastConfetti||time-this.lastConfetti>650)){this.lastConfetti=time;stars(this,this.scale.width*.5,this.scale.height*.32,7);}this.syncParty();}
}
