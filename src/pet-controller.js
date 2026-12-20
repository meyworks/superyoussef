import {care,playCare,sleepPet,cleanPet} from './pet-domain.js';
import {PetMachine} from './pet-machine.js';import {PetGesture} from './pet-gesture.js';import {PetRig} from './pet-rig.js';import {TalkBack} from './talk-back.js';import {PetSounds} from './pet-sounds.js';
export class PetController{
 constructor(scene){
  this.scene=scene;this.app=scene.app;this.room='tummy';this.rig=new PetRig(scene);this.rig.apply(care(this.app.save).appearance);this.gestures=new PetGesture();this.props=[];this.effects=[];this.timers=[];this.motion={angle:0,dy:0};this.water=false;this.bubbles=[];this.wet=0;this.tool=null;this.lastSave=0;
  this.sounds=new PetSounds(()=>this.app.save.settings);this.machine=new PetMachine((state,reason)=>{this.clearEffects();this.sounds.stop();this.motion.angle=0;this.motion.dy=0;if(reason==='complete'&&!care(this.app.save).sleeping)this.scene.returnHome();});
  this.voice=new TalkBack({settings:()=>this.app.save.settings,onState:(phase,message)=>{this.voicePhase=phase;if(this.disposed)return;if(['permission','listening','playback','processing','waiting'].includes(phase)){this.app.voice.stop();this.machine.start(phase==='playback'?'speaking':'listening',{},Infinity,this.scene.time.now);this.scene.stopFlight();this.scene.interaction={phase:'pet'};}else if(this.machine.active&&['listening','speaking'].includes(this.machine.active.type)){this.machine.end();this.scene.returnHome();}if(message)this.message(message);this.syncUI();},onLevel:level=>this.talkLevel=level});
  this.cancel=()=>{this.voice.stop();this.gestures.cancel();this.dragTool=null;this.machine.end();this.sounds.stop();this.app.saveNow();};
  this.gaze=point=>{const b=this.scene.bird;this.rig.gaze.x=Math.max(-1,Math.min(1,(point.x-b.x)/100));this.rig.gaze.y=Math.max(-1,Math.min(1,(point.y-b.y)/100));};scene.game.events.on('gaze',this.gaze);
  this.modalCancel=()=>this.cancel();scene.game.events.on('modal',this.modalCancel);document.addEventListener('visibilitychange',this.cancel);window.addEventListener('pagehide',this.cancel);
 }
 refreshLook(){this.rig.apply(care(this.app.save).appearance);}
 message(text){const el=document.getElementById('pet-caption')||document.getElementById('tummy-reaction');if(el)el.textContent=text;}
 clearEffects(){for(const timer of this.timers)timer.remove();this.timers=[];for(const object of this.effects){this.scene.tweens.killTweensOf(object);object.destroy();}this.effects=[];this.visitor=null;this.held=null;this.cream=null;}
 begin(type,duration=3000,data={}){this.voice.stop();this.app.voice.stop();this.scene.stopFlight();this.scene.instant=null;this.machine.start(type,data,duration,this.scene.time.now);this.scene.interaction={phase:'pet'};this.rig.apply(care(this.app.save).appearance);return this.machine.active.token;}
 later(ms,fn){const token=this.machine.active?.token;const event=this.scene.time.delayedCall(ms,()=>{if(this.machine.valid(token)&&!this.disposed)fn();});this.timers.push(event);}
 effect(key,x,y,w,h,parent=false){const image=this.scene.add.image(x,y,key).setDisplaySize(w,h).setDepth(12);if(parent)this.scene.bird.add(image);this.effects.push(image);return image;}
 move(x,y,duration=650){this.movingUntil=this.scene.time.now+duration;this.scene.tweens.killTweensOf(this.scene.bird);this.scene.tweens.add({targets:this.scene.bird,x,y,duration:this.app.save.settings.reducedMotion?150:duration,ease:'Sine.inOut'});}
 switchRoom(room){
  this.cancel();this.room=room;this.scene.bird.alpha=1;this.app.food.petTab=room;this.water=false;this.tool=null;this.wet=0;for(const p of this.props)p.destroy();this.props=[];for(const b of this.bubbles)b.destroy();this.bubbles=[];
  if(room!=='bedroom'&&care(this.app.save).sleeping)sleepPet(this.app.save,false);
  this.scene.background.setTexture(room==='tummy'?'game-tummy-world':room==='play'?'game-tummy-world':'pet-'+room);
  for(const n of this.scene.nodes)n.image.visible=room==='tummy';if(room==='tummy'){this.scene.background.setOrigin(0,.5);this.scene.layout();}else this.layout();this.app.saveNow();
 }
 layout(){
  if(!this.room||this.room==='tummy')return;const s=this.scene,w=s.scale.width,h=s.scale.height,src=s.background.texture.getSourceImage(),scale=Math.max(w/src.width,h/src.height);s.background.setOrigin(.5).setPosition(w/2,h/2).setDisplaySize(src.width*scale,src.height*scale);
  const base=Math.max(.65,Math.min(1.2,(h-395)/220,w/290));this.baseScale=base;s.home={x:w*.5-12,y:Math.max(275,Math.min(h*.57,h-215-100*base)),scale:base};
  this.scene.stopFlight();this.scene.interaction={phase:'pet-room-enter'};this.scene.tweens.add({targets:s.bird,x:s.home.x,y:s.home.y,scaleX:base,scaleY:base,duration:this.app.save.settings.reducedMotion?100:420,ease:'Sine.inOut',onComplete:()=>{s.interaction=null;}});
  for(const p of this.props)p.destroy();this.props=[];
  const prop=(key,x,y,width,height,depth=3)=>{const p=s.add.image(x,y,key).setDisplaySize(width,height).setDepth(depth);this.props.push(p);return p;};
  if(this.room==='bathroom'){
   this.toilet=prop('pet-toilet',w*.22,h*.61,w*.4,w*.46);this.shower=prop('pet-shower',w*.77,h*.47,w*.38,Math.min(h*.42,w*.7));this.soap=prop('pet-soap',w*.78,h*.68,50,42);this.towel=prop('pet-towel',w*.12,h*.4,48,55);this.mirror=prop('pet-mirror',w*.18,h*.32,58,90);
  }else if(this.room==='bedroom'){
   this.bed=prop('v2-bed',w*.45,h*.63,w*.78,w*.5);const bedSource=this.bed.texture.getSourceImage();this.bedCover=prop('v2-bed',w*.45,h*.63,w*.78,w*.5,9).setCrop(0,bedSource.height*.55,bedSource.width,bedSource.height*.45).setVisible(false);this.lamp=prop('v2-lamp',w*.85,h*.48,60,100);this.night=s.add.rectangle(0,0,w,h,0x0c143a,.0).setOrigin(0).setDepth(4);this.props.push(this.night);this.lampGlow=prop('magic-glow',w*.83,h*.4,180,180,5).setAlpha(.2);
  }else if(this.room==='wardrobe'){
   this.mirror=prop('pet-mirror',w*.74,h*.4,w*.45,h*.43);this.reflection=prop('rig-bird-body-idle',w*.74,h*.41,100,125,4).setAlpha(.5).setFlipX(true);this.reflectedHat=prop('pet-hat',w*.74,h*.41-60,65,35,5).setFlipX(true);this.reflectedGlasses=prop('pet-glasses',w*.74-10,h*.41-22,48,21,5).setFlipX(true);
   if(this.app.save.adventureProgress.babyOwned||this.app.save.inventory.some(e=>e.id==='dino-egg'&&e.stage>=3))this.owned=prop('pet-owned-baby',w*.12,h*.55,52,58);
  }
 }
 bindTouchPlane(){
  const plane=document.getElementById('pet-touch-plane');if(!plane)return;plane.innerHTML='<button id="pet-body-touch" aria-label="اطبطب أو المس العصفور"></button>';const b=plane.firstElementChild;
  b.onpointerdown=e=>{if(e.button>0)return;const p=this.point(e),region=this.rig.region(p.x,p.y);if(this.tool){this.useTool(this.tool,p);this.dragTool={key:this.tool,id:e.pointerId};b.setPointerCapture(e.pointerId);return;}if(!this.gestures.start(e.pointerId,region,p.x,p.y,this.scene.time.now))return;e.preventDefault();b.setPointerCapture(e.pointerId);};
  b.onpointermove=e=>{const p=this.point(e);if(this.dragTool?.id===e.pointerId){this.useTool(this.dragTool.key,p);return;}const gesture=this.gestures.move(e.pointerId,p.x,p.y,this.scene.time.now);if(gesture?.kind==='stroke'){if(this.machine.active?.type!=='stroke')this.begin('stroke',2000,{region:gesture.region});this.machine.active.until=this.scene.time.now+1100;this.rig.gaze.x=(p.x-this.scene.bird.x)/100;if(!this.lastCoo||this.scene.time.now-this.lastCoo>700){this.sounds.play('coo');this.lastCoo=this.scene.time.now;}}if(gesture?.kind==='tail-drag'&&this.machine.active?.type!=='tail')this.touch('tail');};
  b.onpointerup=e=>{if(this.dragTool){this.dragTool=null;return;}const g=this.gestures.end(e.pointerId,this.scene.time.now);if(!g)return;if(g.tumble)this.touch('tumble');else if(g.kind==='tap')this.touch(g.region);else if(g.kind==='hold')this.touch('stroke',g.region);};
  b.onpointercancel=()=>{this.gestures.cancel();this.dragTool=null;};b.onlostpointercapture=()=>{this.gestures.cancel();this.dragTool=null;};
 }
 point(e){const r=document.getElementById('shell').getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
 touch(region,part){
  if(care(this.app.save).sleeping){sleepPet(this.app.save,false);this.app.saveNow();}
  this.begin(region==='head'||region==='face'?'poke':region,region==='tumble'?2000:1600,{region:part||region});this.sounds.play(region==='stroke'?'coo':'squeak');
  if(region==='tumble'){if(!this.app.save.settings.reducedMotion)this.scene.tweens.add({targets:this.motion,angle:360,duration:750,ease:'Sine.inOut',onComplete:()=>this.motion.angle=0});for(let i=0;i<5;i++){const star=this.effect('v2-star',0,0,16,16,true);star.setPosition(Math.cos(i/5*6.28)*80,Math.sin(i/5*6.28)*40-80);this.scene.tweens.add({targets:star,angle:360,alpha:0,duration:1700});}this.later(1300,()=>this.sounds.play('chirp'));}
 }
 toggleVoice(){if(this.voice.enabled){this.voice.stop();return;}if(care(this.app.save).sleeping){sleepPet(this.app.save,false);this.app.saveNow();}this.machine.end();this.clearEffects();this.app.voice.stop();this.scene.game.sound.stopAll();this.voice.toggle();}
 activity(key){
  if(['soap','towel'].includes(key)){this.tool=this.tool===key?null:key;this.message(key==='soap'?'اسحب الصابون على الريش':'اسحب الفوطة وننشّف الريش');return;}
  const s=this.scene,w=s.scale.width,h=s.scale.height,p=care(this.app.save);p.energy=Math.max(0,p.energy-1);p.cleanliness=Math.max(0,p.cleanliness-.5);this.app.saveNow();
  if(key==='flush'){this.flush();return;}if(key==='water'){this.voice.stop();this.water=!this.water;if(this.water){this.begin('shower',120000);this.move(w*.72,s.home.y);this.message('المياه شغالة. نغسل الريش براحتنا!');}else{this.machine.end();s.returnHome();}this.sounds.play('pour');return;}
  if(key==='stretch')sleepPet(this.app.save,false);if(key==='lamp'||key==='bed'){
   if(p.sleeping){sleepPet(this.app.save,false);this.begin('stretch',2300);this.sounds.play('coo');s.returnHome();}
   else{this.begin('settle',1000);this.move(w*.42,h*.57,650);this.later(750,()=>{sleepPet(this.app.save,true);this.machine.end('sleep');this.scene.interaction={phase:'sleep'};this.app.saveNow();});}return;
  }
  this.begin(key,key==='visitor'?7200:key==='phone'?6500:key==='toilet'?5000:4200);
  if(key==='milk'){
   const carton=this.effect('food-milk',75,15,48,56,true),glass=this.effect('pet-glass',-45,44,36,48,true);glass.alpha=.25;this.held={kind:'milk',image:carton};this.scene.tweens.add({targets:carton,angle:-65,duration:700,yoyo:true,hold:800});this.later(650,()=>{this.sounds.play('pour');const stream=s.add.graphics().lineStyle(4,0xfff6e7,.9).lineBetween(50,8,-40,35);s.bird.add(stream);this.effects.push(stream);this.scene.tweens.add({targets:glass,alpha:1,duration:800});this.pourStream=stream;});this.later(2000,()=>{carton.alpha=0;this.pourStream?.destroy();this.scene.tweens.add({targets:glass,x:42,y:-20,angle:-18,duration:500});this.sounds.play('coo');});this.later(3000,()=>{const moustache=this.effect('pet-cream',48,-6,35,14,true);this.held={kind:'milk-face',image:moustache};});
  }else if(key==='pie'){
   const pie=this.effect('pet-pie',-60,h*.45,88,65);this.scene.tweens.add({targets:pie,x:s.bird.x+35*s.bird.scaleX,y:s.bird.y-25*s.bird.scaleY,angle:230,duration:600,onComplete:()=>{pie.visible=false;this.sounds.play('squeak');this.cream=this.effect('pet-cream',34,-30,105,70,true);this.scene.tweens.add({targets:this.cream,displayHeight:83,duration:1200});}});this.later(2700,()=>{if(this.cream)this.scene.tweens.add({targets:this.cream,alpha:0,x:62,duration:700});this.sounds.play('chirp');});
  }else if(key==='scratch'){
   this.move(w*.48,s.home.y-12);this.later(650,()=>{this.sounds.play('scratch');const g=s.add.graphics().setDepth(18);this.effects.push(g);const scratch={progress:0};s.tweens.add({targets:scratch,progress:1,duration:650,onUpdate:()=>{g.clear();const m=s.bird.getWorldTransformMatrix();for(let i=0;i<3;i++){const from=m.transformPoint(-4+i*7,66),to=m.transformPoint(5+i*7,66+20*scratch.progress);g.lineStyle(2,0xc9f3ff,.8).lineBetween(from.x,from.y,to.x,to.y);}}});this.scene.tweens.add({targets:g,alpha:0,delay:1400,duration:1100});});
  }else if(key==='phone'){
   const phone=this.effect('pet-phone',75,20,45,67,true);this.held={kind:'phone',image:phone};const variant=Math.floor(Math.random()*3);for(let i=0;i<3;i++)this.later(i*320,()=>this.sounds.play('ring'));this.later(1100,()=>this.scene.tweens.add({targets:phone,x:64,y:-32,angle:variant?12:-12,duration:350}));const conversations=[['chirp','coo','chirp','coo','chirp'],['coo','chirp','squeak','chirp','coo'],['chirp','chirp','coo','squeak','coo']];conversations[variant].forEach((sound,i)=>this.later(1700+i*(variant===1?710:650),()=>this.sounds.play(sound)));this.phoneVariant=variant;
  }else if(key==='visitor'){
   const bird=s.add.container(-70,h*.4).setDepth(10),body=s.add.image(0,0,'pet-visitor').setDisplaySize(60,70),left=s.add.image(-20,3,'v2-wing-left').setDisplaySize(37,46).setTint(0xffd447),right=s.add.image(20,3,'v2-wing-right').setDisplaySize(37,46).setTint(0xffd447);bird.add([left,right,body]);this.effects.push(bird);this.visitor={bird,left,right,variant:Math.floor(Math.random()*3)};
   const paths=[[.8,-90,.2,-30],[.2,-130,.8,-65],[.7,-45,.3,-140]],path=paths[this.visitor.variant];bird.x=this.visitor.variant===1?w+70:-70;this.scene.tweens.add({targets:bird,x:w*path[0],y:s.home.y+path[1],duration:1200,ease:'Sine.inOut',onComplete:()=>this.scene.tweens.add({targets:bird,x:w*path[2],y:s.home.y+path[3],duration:1800,yoyo:true,repeat:1,ease:'Sine.inOut'})});this.sounds.play('chirp');
  }else if(key==='toilet'){
   this.move(w*.22,h*.53);this.message('نقعد شوية، وبعدين السيفون!');this.later(2400,()=>this.flush());
  }else if(key==='flush'){this.flush();}
 }
 flush(){this.sounds.play('flush');const s=this.scene,g=s.add.graphics().setDepth(5);this.effects.push(g);for(let i=0;i<4;i++)g.lineStyle(2,0x7ce7ff,.7).strokeEllipse(this.toilet?.x||80,(this.toilet?.y||s.home.y)-12,35-i*5,12-i*2);s.tweens.add({targets:g,angle:5,alpha:0,duration:700});cleanPet(this.app.save,3);this.app.saveNow();}
 bindTool(button,key){let active=null;button.onpointerdown=e=>{this.voice.stop();e.preventDefault();button.setPointerCapture(e.pointerId);active={id:e.pointerId,p:this.point(e),moved:false};};button.onpointermove=e=>{if(active?.id!==e.pointerId)return;const p=this.point(e);if(Math.hypot(p.x-active.p.x,p.y-active.p.y)>8)active.moved=true;if(active.moved){if(!this.toolGhost)this.toolGhost=this.scene.add.image(p.x,p.y,'pet-'+key).setDisplaySize(52,52).setDepth(30);this.toolGhost.setPosition(p.x,p.y);this.useTool(key,p);}};button.onpointerup=e=>{if(active?.id!==e.pointerId)return;const tap=!active.moved;active=null;this.toolGhost?.destroy();this.toolGhost=null;if(tap)this.activity(key);};button.onpointercancel=()=>{active=null;this.toolGhost?.destroy();this.toolGhost=null;};}
 useTool(key,point){if(!this.rig.region(point.x,point.y))return;if(key==='soap'){if(!this.lastWash||this.scene.time.now-this.lastWash>350){this.lastWash=this.scene.time.now;this.sounds.play('coo');}cleanPet(this.app.save,.25);if(this.bubbles.length<24){const b=this.scene.add.image(point.x,point.y,'magic-glow').setDisplaySize(16,16).setTint(0xd9ffff).setAlpha(.5).setDepth(15);this.bubbles.push(b);}}
  else{this.wet=Math.max(0,this.wet-.1);cleanPet(this.app.save,.6);if(this.bubbles.length)this.bubbles.pop().destroy();this.begin('dry',1200);this.sounds.play('coo');}this.app.saveNow();}
 poseOptions(time){const p=care(this.app.save),a=this.machine.current(time),options={resting:p.sleeping,petAction:a,voicePhase:this.voicePhase,talkLevel:this.talkLevel||0,petBlink:p.sleeping||a?.type==='stroke'};if(a)options.instant={feeling:a.type==='stroke'?'happy':'curious',weight:1};return options;}
 update(time,delta=16){
  if(this.disposed)return;playCare(this.app.save,delta/1000,{active:!document.hidden&&!!this.machine.active});const p=care(this.app.save),a=this.machine.current(time),s=this.scene,t=time/1000,calm=this.app.save.settings.reducedMotion;
  this.refreshLook();
  if(this.room==='play'&&!a&&!p.sleeping&&!this.voice.enabled&&!calm&&time>(this.nextWalk||12000)){this.nextWalk=time+14000;this.begin('walk',1900);this.move(s.home.x+(Math.random()>.5?32:-32),s.home.y,1600);}
  if(time<(this.movingUntil||0)&&!calm){s.leftWing.angle=-8+Math.sin(t*18)*30;s.rightWing.angle=-s.leftWing.angle;}if(a){const elapsed=time-a.started;if(a.type==='stroke'){s.head.angle=this.rig.gaze.x*7-2;s.leftWing.angle=-28;s.rightWing.angle=28;}
   if(['poke','belly'].includes(a.type)){s.head.angle=Math.sin(elapsed*.015)*8*Math.exp(-elapsed/700);s.bird.angle=a.type==='belly'?Math.sin(elapsed*.013)*5:0;}
   if(['tail','left-foot','right-foot','stretch','dry'].includes(a.type)&&!calm){s.bird.y+=(a.type==='tail'?-Math.abs(Math.sin(elapsed*.01))*1.2:Math.sin(elapsed*.014)*.3);s.leftWing.angle=-10+Math.sin(t*15)*27;s.rightWing.angle=-s.leftWing.angle;}
   if(a.type==='tumble')s.bird.angle=this.motion.angle;
   if(a.type==='listening'){s.head.angle=12;s.leftWing.angle=53;s.rightWing.angle=22;}
   if(a.type==='speaking'||a.type==='phone'){s.head.angle=Math.sin(t*(a.type==='phone'?9+(this.phoneVariant||0)*3:12))*(this.talkLevel||.5)*9;s.leftWing.angle=-20+Math.sin(t*7)*8;}
   if(a.type==='pie'&&elapsed>2600)s.rightWing.angle=-125+Math.sin(t*15)*10;
   if(a.type==='milk'){s.rightWing.angle=-60;s.leftWing.angle=25;}
   if(a.type==='toilet'){s.head.angle=Math.sin(t*3)*5;}
  }
  if(this.visitor){const v=this.visitor;v.left.angle=Math.sin(t*19)*30;v.right.angle=-v.left.angle;const targetX=Math.max(90,Math.min(s.scale.width-90,v.bird.x-55)),targetY=Math.max(285,Math.min(s.scale.height-230,v.bird.y+35));s.bird.x+=(targetX-s.bird.x)*.025;s.bird.y+=(targetY-s.bird.y)*.025;this.rig.gaze.x=Math.sign(v.bird.x-s.bird.x);}
  if(this.water&&this.room==='bathroom'){
   this.wet=Math.min(1,this.wet+delta*.0002);if(!this.lastDrop||time-this.lastDrop>90){this.lastDrop=time;const drop=s.add.image(s.scale.width*.72+(Math.random()-.5)*32,s.home.y-125,'magic-glow').setDisplaySize(4,12).setTint(0x9ceeff).setDepth(14);s.tweens.add({targets:drop,y:s.home.y+90,alpha:0,duration:550,onComplete:()=>drop.destroy()});}
   if(this.bubbles.length&&Math.random()<delta/500){this.bubbles.shift().destroy();cleanPet(this.app.save,1.4);}
  }
  if(this.room==='bedroom'&&this.night){this.night.alpha=p.lamp?0:.6;this.bedCover.visible=p.sleeping;this.scene.bird.alpha=p.lamp?1:.8;this.lampGlow.alpha=p.lamp?.25:.03;if(p.sleeping){s.sleep.alpha=1;s.sleep.visible=true;s.body.alpha=0;s.head.alpha=0;s.leftWing.alpha=0;s.rightWing.alpha=0;s.interaction={phase:'sleep'};}}
  if(this.reflection&&this.room==='wardrobe'){const code=Object.values(p.appearance).join('-');this.reflection.setTexture(`pet-full-${code}-idle`);this.reflectedHat.visible=p.appearance.hat==='cap';this.reflectedGlasses.visible=p.appearance.glasses==='round';}
  if(p.energy<25&&!a&&!p.sleeping){s.head.angle=7;s.leftWing.angle=-45;s.rightWing.angle=45;}
  this.rig.update(time,{petAction:a,voicePhase:this.voicePhase,talkLevel:this.talkLevel||0,sleeping:p.sleeping,petBlink:a?.type==='stroke'||p.energy<25&&!a&&time%6000<1300});
  this.syncUI();if(time-this.lastSave>10000){this.lastSave=time;this.app.saveNow();}
  const d=document.getElementById('shell').dataset;d.petAction=a?.type||'idle';d.petVoice=this.voicePhase||'off';d.petEnergy=String(Math.round(p.energy));d.petClean=String(Math.round(p.cleanliness));d.petSleeping=String(p.sleeping);d.petRegions=JSON.stringify(this.regionCenters());
 }
 regionCenters(){const root=this.scene.bird,m=root.getWorldTransformMatrix(),feet=this.rig.feet;return Object.fromEntries([['head',12,-74],['face',34,-30],['belly',24,42],['left-foot',feet[0].x,feet[0].y],['right-foot',feet[1].x,feet[1].y],['tail',-62,55]].map(([key,x,y])=>{const p=m.transformPoint(x,y);return[key,{x:p.x,y:p.y}];}));}
 syncUI(){const p=care(this.app.save);const e=document.getElementById('pet-energy'),c=document.getElementById('pet-clean');if(e)e.value=p.energy;if(c)c.value=p.cleanliness;const mic=document.getElementById('pet-mic');if(mic){mic.setAttribute('aria-pressed',String(this.voice.enabled));mic.dataset.phase=this.voicePhase||'off';const span=mic.querySelector('span');if(span)span.textContent=this.voicePhase==='listening'?'بسمعك':this.voicePhase==='playback'?'برد عليك':this.voice.enabled?'اقفل الميكروفون':'كلّمني';}
  const b=document.getElementById('pet-body-touch');if(b){const s=this.scene,root=s.bird,w=240*Math.abs(root.scaleX),h=220*Math.abs(root.scaleY);Object.assign(b.style,{left:(root.x-w/2)+'px',top:(root.y-h/2)+'px',width:w+'px',height:h+'px'});}
 }
 dispose(){this.disposed=true;this.voice.dispose();this.machine.end();this.clearEffects();this.sounds.dispose();this.rig.dispose();this.toolGhost?.destroy();this.props.forEach(p=>p.destroy());this.bubbles.forEach(b=>b.destroy());this.scene.game.events.off('modal',this.modalCancel);this.scene.game.events.off('gaze',this.gaze);document.removeEventListener('visibilitychange',this.cancel);window.removeEventListener('pagehide',this.cancel);this.app.saveNow();}
}
