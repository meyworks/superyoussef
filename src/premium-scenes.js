import {roomHitExclusions,exclusionPath} from './ui-layout.js';
import hitShapes from './character-hit-shapes.json';
import Phaser from 'phaser';
import {loadAdventure,RoomEgg} from './adventure-scenes.js';
import {LayeredPetRig as PetRig} from './skeletal-pet-rig.js';
import {FramePetRenderer} from './frame-pet-renderer.js';
import frameManifest from './frame-character-manifest.json';
import rigParts from './rig-parts.json';
import {petLayout,rectForProp} from './pet-layout.js';
import {GazePipeline,LidPipeline} from './gaze-pipeline.js';
import {catalog} from './domain.js';
import gameplayAssets from './gameplay-assets.json';

const keys=['hero-body','hero-full','head-idle','head-smile','head-blink','head-laugh','head-cheer','cape','portal','train','car','chest','bed','lamp','nest','bird-idle','bird-blink','bird-happy','bird-sleep','wing-left','wing-right','star'];
const frameReview=new URLSearchParams(location.search).get('character')!=='rig';
export class PremiumBoot extends Phaser.Scene {
 constructor(){super('Boot');}
 preload(){
  this.load.on('loaderror',file=>this.game.events.emit('scene:loaderror','Boot',file.key));
  const base=import.meta.env.BASE_URL;
  for(const key of ['egg-0','egg-1','egg-2','baby'])this.load.image(`ad-${key}`,`${base}assets/adventure/${key}.webp`);
  frameManifest.files.forEach((file,i)=>this.load.image(`whole-body-${i}`,`${base}assets/frame-character/${file}`));
  const legacyKeys=new Set(['hero-body','hero-full','head-idle','head-smile','head-blink','head-laugh','head-cheer','cape','portal','bird-idle','bird-blink','bird-happy']);
  keys.filter(key=>!frameReview||!legacyKeys.has(key)).forEach(key=>this.load.image(`v2-${key}`,`${base}assets/overhaul/${key}.png`));
  Object.keys(rigParts.parts).filter(key=>frameReview?['bird-body-idle','bird-head-idle','bird-head-blink'].includes(key):!key.startsWith('arm-')&&!['torso','palm'].includes(key)).forEach(key=>this.load.image(`rig-${key}`,`${base}assets/rig/${key}.png`));
  if(!frameReview){if(this.game.renderer.type!==Phaser.WEBGL)this.load.image('arm-connected-body',`${base}assets/arm-fix/connected-upper-body.png`);for(const key of ['pinned-shirt','left-surface','right-surface'])this.load.image(`arm-${key}`,`${base}assets/arm-fix/${key}.png`);}
  this.load.image('v2-room',`${base}assets/overhaul/room.webp`);
  ['chirp','tap','celebrate'].forEach(key=>this.load.audio(key,`${base}assets/${key}.wav`));
  ['boing','laugh','train-sound','car-sound','rest'].forEach(key=>this.load.audio(key,`${base}assets/overhaul/${key}.wav`));
  this.failures=[];
  this.load.on('progress',n=>{const p=document.querySelector('#loading progress');if(p)p.value=n;});
  this.load.on('loaderror',file=>this.failures.push(file.key));
 }
 create(){
  if(this.failures.length){const message=document.querySelector('#loading span');if(message)message.textContent='فيه رسومات مش اتحمّلت. حدّث الصفحة.';return;}
  if(this.game.renderer.type===Phaser.WEBGL&&!this.game.renderer.pipelines.has('PetGaze'))this.game.renderer.pipelines.add('PetGaze',new GazePipeline(this.game));
  if(this.game.renderer.type===Phaser.WEBGL&&!this.game.renderer.pipelines.has('PetLids'))this.game.renderer.pipelines.add('PetLids',new LidPipeline(this.game));
  if(!this.textures.exists('magic-glow')){
   const tex=this.textures.createCanvas('magic-glow',256,256),ctx=tex.context;
   const gradient=ctx.createRadialGradient(128,128,0,128,128,128);
   gradient.addColorStop(0,'rgba(175,168,255,.58)');gradient.addColorStop(.65,'rgba(117,74,218,.63)');gradient.addColorStop(1,'rgba(133,80,255,0)');
   ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);tex.refresh();
  }
  if(!this.textures.exists('contact-shadow')){
   const tex=this.textures.createCanvas('contact-shadow',256,96),ctx=tex.context;ctx.save();ctx.translate(128,48);ctx.scale(128,48);
   const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(14,18,34,.95)');g.addColorStop(.35,'rgba(14,18,34,.65)');g.addColorStop(1,'rgba(14,18,34,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();tex.refresh();
  }
  this.game.events.emit('world:ready');this.scene.start('Home');
 }
}
class LivingRoom extends Phaser.Scene {
 constructor(key){super(key);}
 createRoom(room){
  this.eggCompanion=null;
  this.app=this.game.registry.get('app');this.room=room;this.bindings=[];this.playing=false;this.caught=0;this.modalOpen=false;this.toyBusy={};this.reactionIndex=0;
  this.background=this.add.image(0,0,'v2-room');
  this.night=this.add.rectangle(0,0,1,1,0x0b1749,1).setOrigin(0).setAlpha(0).setDepth(2);
  this.floorShadow=this.add.image(0,0,'contact-shadow').setAlpha(.23).setDepth(5);
  this.footShadows={left:this.add.image(0,0,'contact-shadow').setDepth(7),right:this.add.image(0,0,'contact-shadow').setDepth(7)};
  this.props={};
  for(const key of ['bed','lamp','nest','chest','train','car'])this.props[key]=this.add.image(0,0,`v2-${key}`).setOrigin(.5,1).setDepth(key==='bed'||key==='nest'||key==='lamp'?3:10).setVisible(room);
  this.lampGlow=this.add.image(0,0,'magic-glow').setTint(0xffd080).setAlpha(.26).setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setVisible(room);
  this.rig=frameReview?new FramePetRenderer(this):new PetRig(this);
  this.star=this.add.image(0,0,'v2-star').setDisplaySize(58,58).setDepth(15).setVisible(false);
  this.dust=[];
  for(let i=0;i<12;i++){const p=this.add.image(0,0,'v2-star').setDisplaySize(3+Math.random()*3,3+Math.random()*3).setDepth(4).setAlpha(.12);this.dust.push({p,x:Math.random(),y:Math.random(),phase:Math.random()*7});}
  this.layout();if(room)this.eggCompanion=new RoomEgg(this);
  this.scale.on('resize',this.layout,this);
  this.bind('hero:tap',()=>this.reactHero());
  this.bind('hero:face',()=>this.reactHero('laugh'));
  this.bind('hero:wave',()=>this.reactHero('wave'));this.bind('hero:dance',()=>this.reactHero('dance'));
  this.bind('bird:tap',()=>{if(this.rig.birdOut)this.toggleNest();else{this.rig.birdReact();this.app.emitState('bird',this.app.birdState().state);if(this.app.birdState().state!=='low-energy')this.sparkles(this.layoutData.tummy.x,this.layoutData.tummy.y,5);}});
  this.bind('gaze',({x,y})=>this.rig.lookAt(x,y));
  this.bind('hud:ready',()=>{this.syncTargets();if(this.playing)this.updateHint(`نجوم اللعب: ${this.caught} / 5`);});
  this.bind('pose:change',()=>this.reactHero(this.app.save.equippedItems.includes('pose-cheer')?'celebrate':'laugh'));
  this.bind('lamp:change',()=>this.setLight());
  this.bind('preferences:change',()=>{this.setLight();if(this.playing)this.positionStar();});
  this.bind('modal',open=>{this.modalOpen=open;});
  if(room){
   this.bind('room:play',this.startPlay);this.bind('room:star',this.catchStar);
   this.bind('room:train',()=>this.toy('train'));this.bind('room:car',()=>this.toy('car'));
   this.bind('room:bed',this.rest);this.bind('room:nest',this.toggleNest);
   this.bind('room:chest',()=>{this.animateChest();this.time.delayedCall(this.app.save.settings.reducedMotion?0:300,()=>{if(!this.modalOpen)this.app.inventory();});});
  }
  this.setLight(true);
  if(!this.app.save.settings.reducedMotion)this.cameras.main.fadeIn(170,13,28,56);
  this.app.sceneReady(this.scene.key);
  this.events.once('shutdown',()=>{this.scale.off('resize',this.layout,this);this.bindings.forEach(([name,fn])=>this.game.events.off(name,fn,this));this.rig.destroy();this.rig=null;});
 }
 bind(name,fn){this.game.events.on(name,fn,this);this.bindings.push([name,fn]);}
 layout(){
  const {width:w,height:h}=this.scale;this.layoutData=petLayout(w,h,this.room);
  const source=this.textures.get('v2-room').getSourceImage(),bgScale=Math.max(w/source.width,h/source.height);
  this.background.setPosition(w/2,h/2).setDisplaySize(source.width*bgScale,source.height*bgScale);this.night.setSize(w,h);
  this.rig.layout(this.layoutData);this.floorShadow.setPosition(w*.5,this.layoutData.baseline-3).setDisplaySize(w*.65,32);
  for(const [key,obj]of Object.entries(this.props)){const p=this.layoutData.props[key],im=this.textures.get(`v2-${key}`).getSourceImage();obj.setOrigin(.5,.5).setPosition(p.x,p.y).setDisplaySize(p.width,p.width*im.height/im.width);}
  this.lampGlow.setPosition(this.props.lamp.x,this.props.lamp.y-this.props.lamp.displayHeight*.17).setDisplaySize(w*.32,w*.32);
  this.eggCompanion?.layout();this.syncTargets();if(this.playing)this.positionStar();
 }
 syncTargets(){
  const l=this.layoutData;if(!l)return;
  this.app.positionTarget('hero-tap',{x:l.hero.x,y:l.hero.y+l.hero.height*.66,width:l.hero.width,height:l.hero.height*.34});this.app.positionTarget('face-tap',l.face);
  this.app.positionTarget('bird-tap',{x:l.tummy.x-l.tummy.r,y:l.tummy.y-l.tummy.r,width:l.tummy.r*2,height:l.tummy.r*2});
  if(this.room)for(const[key,obj]of Object.entries(this.props)){
   // The bed sits behind Youssef. Keep its target on the exposed left edge,
   // rather than asking a child to tap through his now accurately tracked hand.
   this.app.positionTarget(`object-${key}`,{x:obj.x-28,y:obj.y-28,width:56,height:56});
  }
  if(this.playing)this.positionStar();
  this.app.geometry(l);
 }
 reactHero(type){if(this.modalOpen)return;const next=type||(['jump','wave','dance','celebrate'][this.reactionIndex++%4]);if(this.rig.react(next)){this.app.emitState('hero',next);if(next==='celebrate')this.sparkles(this.layoutData.x,this.layoutData.top+this.layoutData.height*.3,9);}}
 setLight(immediate=false){
  const value=this.app.save.roomLayout.night?.57:0;
  this.tweens.killTweensOf(this.night);this.tweens.add({targets:this.night,alpha:value,duration:immediate||this.app.save.settings.reducedMotion?0:650});
  this.rig.setLighting(this.app.save.roomLayout.night?1:0);
 }
 toy(key){
  if(this.toyBusy[key]||this.modalOpen)return;this.toyBusy[key]=true;const obj=this.props[key],base=this.layoutData.props[key];
  this.app.effect(key==='train'?'train-sound':'car-sound');this.app.emitState(key,'moving');
  this.app.save.roomLayout[`${key}Plays`]=(this.app.save.roomLayout[`${key}Plays`]||0)+1;this.app.saveNow();
  if(this.app.save.settings.reducedMotion){this.sparkles(obj.x,obj.y-obj.displayHeight,3);this.toyBusy[key]=false;this.app.emitState(key,'idle');return;}
  const target=key==='train'?this.scale.width*.65:this.scale.width*.3;
  this.tweens.add({targets:obj,x:target,y:base.y-3,angle:key==='train'?-2:3,duration:key==='train'?1800:1000,yoyo:true,ease:'Sine.inOut',onComplete:()=>{obj.setPosition(base.x,base.y).setAngle(0);this.toyBusy[key]=false;this.app.emitState(key,'idle');}});
  for(let i=0;i<5;i++)this.time.delayedCall(i*200,()=>this.sparkles(obj.x-obj.displayWidth*.27,obj.y-obj.displayHeight*.8,2));
 }
 animateChest(){const obj=this.props.chest;if(!this.app.save.settings.reducedMotion)this.tweens.add({targets:obj,angle:7,duration:90,yoyo:true,repeat:2,ease:'Sine.inOut'});this.app.effect('tap');this.sparkles(obj.x,obj.y-obj.displayHeight,7);}
 rest(){this.app.save.roomLayout.night=true;this.app.saveNow();this.setLight();this.rig.react('rest');if(!this.rig.birdOut)this.toggleNest();this.updateHint('تصبح على خير يا بطل');this.app.emitState('bed','resting');}
 toggleNest(){
  if(this.birdTransfer)return;this.birdTransfer=true;
  const rig=this.rig,l=this.layoutData,m=rig.portal.getWorldTransformMatrix(),bird=rig.bird;
  const destination=this.props.nest;
  const duration=this.app.save.settings.reducedMotion?0:750;
  if(!rig.birdOut){
   rig.birdOut=true;rig.resting=true;bird.clearMask();bird.setDepth(9).setPosition(m.tx,m.ty).setScale(l.scale);rig.setBirdTexture('idle');
   this.tweens.add({targets:bird,x:destination.x,y:destination.y,scaleX:l.scale*.95,scaleY:l.scale*.95,duration,ease:'Sine.inOut',onComplete:()=>{rig.setBirdTexture('sleep');this.birdTransfer=false;}});
  }else{
   rig.resting=false;rig.setBirdTexture('idle');
   this.tweens.add({targets:bird,x:m.tx,y:m.ty,scaleX:l.scale,scaleY:l.scale,duration,ease:'Sine.inOut',onComplete:()=>{rig.attachBird();this.birdTransfer=false;rig.birdReact();}});
  }
  this.app.effect('chirp');this.app.emitState('bird',rig.birdOut?'resting':'tummy');
 }
 sparkles(x,y,count){if(this.app.save.settings.reducedMotion)return;for(let i=0;i<count;i++){const p=this.add.image(x,y,'v2-star').setDisplaySize(9+Math.random()*7,9+Math.random()*7).setDepth(18);const a=i/count*Math.PI*2;this.tweens.add({targets:p,x:x+Math.cos(a)*44,y:y+Math.sin(a)*40-10,alpha:0,angle:80,duration:800,onComplete:()=>p.destroy()});}}
 startPlay(){if(this.playing){this.playing=false;this.star.visible=false;document.getElementById('room-star').hidden=true;this.updateHint('نلعب في الغرفة سوا!');return;}this.playing=true;this.caught=0;this.star.setVisible(true);this.positionStar();this.updateHint('المس النجمة اللامعة!');this.app.voice.play('play');}
 updateHint(text){this.app.hint(text);}
 positionStar(){
  const points=[[.5,.2],[.76,.35],[.25,.55],[.7,.73],[.5,.45]];const[x,y]=points[this.caught%5];
  this.star.setPosition(this.scale.width*x,168+y*(this.scale.height-272));this.app.positionTarget('room-star',{x:this.star.x-30,y:this.star.y-30,width:60,height:60});
  const target=document.getElementById('room-star');if(target)target.hidden=false;
 }
 catchStar(){
  if(!this.playing||this.modalOpen)return;this.app.effect('tap');this.sparkles(this.star.x,this.star.y,7);this.caught++;
  if(this.caught===5){this.playing=false;this.star.setVisible(false);const target=document.getElementById('room-star');if(target)target.hidden=true;this.updateHint('أحسنت يا يوسف! نلعب تاني؟');this.reactHero('celebrate');this.rig.birdReact();this.app.save.roomLayout.starGames=(this.app.save.roomLayout.starGames||0)+1;this.app.saveNow();}
  else{this.updateHint(`نجوم اللعب: ${this.caught} / 5`);this.positionStar();}
 }
 update(time,delta){
  if(!this.rig)return;this.rig.update(time,delta);const play=document.getElementById('play-together');if(play&&play.dataset.playing!==String(this.playing)){play.dataset.playing=this.playing;play.setAttribute('aria-pressed',this.playing);play.querySelector('span').textContent=this.playing?'نوقف':'نلعب';play.querySelector('img').src=this.app.asset(this.playing?'adventure/pause.webp':'overhaul/icon-play.png');}const c=this.rig.composition||this.layoutData;const hero=document.getElementById('hero-tap');if(hero){Object.assign(hero.style,{left:c.left+'px',top:c.top+'px',width:(1024*c.scale)+'px',height:(1536*c.scale)+'px'});hero.style.clipPath=frameReview?hitShapes[this.rig.frameIndex||0]:'none';hero.disabled=this.playing;}for(const b of document.querySelectorAll('.object-target,#room-egg'))b.disabled=this.playing;this.eggCompanion?.update(time);const plane=document.getElementById('hero-touch-plane');if(plane){const key=[this.scale.width,this.scale.height,this.room,!!this.app.save.inventory.length].join(',');if(plane.dataset.regionKey!==key){const rects=this.room?roomHitExclusions(this.scale.width,this.scale.height,!!this.app.save.inventory.length):[];plane.style.clipPath=rects.length?exclusionPath(this.scale.width,this.scale.height,rects):'none';plane.dataset.hitExclusions=JSON.stringify(rects);plane.dataset.regionKey=key;}}
  if(this.rig.feet)for(const[side,foot]of Object.entries(this.rig.feet)){
   const ground=this.layoutData.baseline-4,lift=Math.max(0,ground-foot.y),shadow=this.footShadows[side];
   shadow.setPosition(foot.x,ground).setDisplaySize(this.scale.width*.21+lift*.4,13+lift*.1).setAlpha(Math.max(.08,.52-lift*.012));
  }
  const calm=this.app.save.settings.reducedMotion;
  this.dust.forEach(({p,x,y,phase})=>{p.visible=!calm;p.x=x*this.scale.width+(calm?0:Math.sin(time*.00015+phase)*9);p.y=((y+time*.000009)%1)*this.scale.height;p.alpha=.08+.08*Math.sin(time*.001+phase);});
  if(this.playing&&!calm)this.star.angle=Math.sin(time*.002)*9;
  this.lampGlow.alpha=calm?.25:.25+Math.sin(time*.0015)*.025;
 }
}
export class PremiumHome extends LivingRoom {constructor(){super('Home');}create(){this.createRoom(false);}}
export class PremiumHeroRoom extends LivingRoom {constructor(){super('HeroRoom');}create(){this.createRoom(true);}}
