import {microphoneLabel} from './pet-text.js';
import {PetEmotions,isParentEmotion} from './pet-emotions.js';
import {canvasMap,touchesBird,sweptContact} from './pet-surface.js';
import {petPerformance} from './pet-performance.js';
import {care,playCare,sleepPet,cleanPet,bathContact,fullyRested} from './pet-domain.js';
import {PetMachine} from './pet-machine.js';import {PetGesture} from './pet-gesture.js';import {PetRig} from './pet-rig.js';import {TalkBack} from './talk-back.js';import {PetSounds} from './pet-sounds.js';
export class PetController{
 constructor(scene){
  this.scene=scene;this.app=scene.app;this.room='tummy';this.rig=new PetRig(scene);this.rig.apply(care(this.app.save).appearance);this.gestures=new PetGesture();this.props=[];this.roomPan={value:0};this.effects=[];this.timers=[];this.motion={angle:0,dy:0};this.joints={head:0,torsoX:0,torsoY:0};this.water=false;this.bubbles=[];this.wet=0;this.tool=null;this.lastSave=0;
  this.sounds=new PetSounds(()=>this.app.save.settings);this.machine=new PetMachine((state,reason)=>{this.emotions?.stop();this.clearEffects();this.sounds.stop();this.motion.angle=0;this.motion.dy=0;if(state.type==='toilet')this.panRoom(0);if(reason==='complete'&&!care(this.app.save).sleeping)this.scene.returnHome();});
  this.emotions=new PetEmotions(this);
  this.voice=new TalkBack({settings:()=>this.app.save.settings,onState:(phase,message)=>{this.voicePhase=phase;if(this.disposed)return;if(['permission','listening','playback','processing','waiting'].includes(phase)){this.app.voice.stop();this.machine.start(phase==='playback'?'speaking':'listening',{},Infinity,this.scene.time.now);this.scene.stopFlight();this.scene.interaction={phase:'pet'};}else if(this.machine.active&&['listening','speaking'].includes(this.machine.active.type)){this.machine.end();this.scene.returnHome();}if(message)this.message(message);this.syncUI();},onLevel:level=>this.talkLevel=level});
  this.cancel=()=>{this.finishTool(null,true);this.voice.stop();this.gestures.cancel();this.dragTool=null;this.inputOwner=null;this.toolGhost?.destroy();this.toolGhost=null;for(const p of [this.soap,this.towel])if(p?.scene)p.visible=true;document.getElementById('shell')?.classList.remove('pet-dragging');this.water=false;this.machine.end();this.sounds.stopAll();this.app.saveNow();};
  this.gaze=point=>{point=this.point({clientX:point.x+document.getElementById('shell').getBoundingClientRect().left,clientY:point.y+document.getElementById('shell').getBoundingClientRect().top});const b=this.scene.bird;this.rig.gaze.x=Math.max(-1,Math.min(1,(point.x-b.x)/100));this.rig.gaze.y=Math.max(-1,Math.min(1,(point.y-b.y)/100));};scene.game.events.on('gaze',this.gaze);
  this.modalCancel=()=>this.cancel();scene.game.events.on('modal',this.modalCancel);document.addEventListener('visibilitychange',this.cancel);window.addEventListener('pagehide',this.cancel);
 }
 refreshLook(){this.rig.apply(care(this.app.save).appearance);}
 message(text){const el=document.getElementById('pet-caption')||document.getElementById('tummy-reaction');if(el)el.textContent=text;}
 clearEffects(){this.scene.tweens.killTweensOf(this.motion);for(const timer of this.timers)timer.remove();this.timers=[];for(const object of this.effects){this.scene.tweens.killTweensOf(object);object.destroy();}this.effects=[];this.visitor=null;this.held=null;this.cream=null;}
 begin(type,duration=3000,data={}){this.voice.stop();this.app.voice.stop();this.scene.stopFlight();this.scene.instant=null;this.machine.start(type,data,duration,this.scene.time.now);this.scene.interaction={phase:'pet'};this.anchor={x:this.scene.bird.x,y:this.scene.bird.y};this.rig.apply(care(this.app.save).appearance);return this.machine.active.token;}
 later(ms,fn){const token=this.machine.active?.token;const event=this.scene.time.delayedCall(ms,()=>{if(this.machine.valid(token)&&!this.disposed)fn();});this.timers.push(event);}
 effect(key,x,y,w,h,parent=false){const image=this.scene.add.image(x,y,key).setDisplaySize(w,h).setDepth(12);if(parent)this.scene.bird.add(image);this.effects.push(image);return image;}
 move(x,y,duration=650){const bounded=this.framePoint(x,y);x=bounded.x;y=bounded.y;this.movingUntil=this.scene.time.now+duration;this.sounds.play('wing');if(this.machine.active)this.later(duration,()=>this.sounds.play('landing'));this.scene.tweens.killTweensOf(this.scene.bird);this.scene.tweens.add({targets:this.scene.bird,x,y,duration:this.app.save.settings.reducedMotion?150:duration,ease:'Sine.inOut'});}
 framePoint(x,y){const s=this.scene,k=s.home?.scale||1,pad=Math.min(s.scale.width/2,12+150*k);return{x:Math.max(pad,Math.min(s.scale.width-pad,x)),y:Math.max(180+130*k,Math.min(s.scale.height-211-105*k,y))};}
 panRoom(value,duration=450){if(this.disposed)return;const s=this.scene,nodes=[s.background,...this.props];for(const n of nodes)if(n?.scene&&n.petBaseX==null)n.petBaseX=n.x-this.roomPan.value;s.tweens.killTweensOf(this.roomPan);const apply=()=>{for(const n of nodes)if(n?.scene)n.x=n.petBaseX+this.roomPan.value;};if(!duration){this.roomPan.value=value;apply();return;}s.tweens.add({targets:this.roomPan,value,duration,ease:'Sine.inOut',onUpdate:apply});}
 switchRoom(room){
  this.cancel();this.panRoom(0,0);this.room=room;this.scene.bird.alpha=1;this.app.food.petTab=room;for(const part of [this.scene.body,this.scene.head,this.scene.leftWing,this.scene.rightWing,this.scene.sleep,...this.rig.feet,this.rig.hat,this.rig.glasses])part.clearTint();this.water=false;this.tool=null;this.wet=0;for(const p of this.props)p.destroy();this.props=[];for(const b of this.bubbles)b.destroy();this.bubbles=[];
  care(this.app.save).room=room;this.wet=care(this.app.save).bath.wetness;this.sounds.play('transition');
  this.scene.background.setTexture(room==='tummy'?'game-tummy-world':room==='play'?'game-tummy-world':'pet-'+room);
  for(const n of this.scene.nodes)n.image.visible=room==='tummy';if(room==='tummy'){this.scene.background.setOrigin(0,.5);this.scene.layout();}else this.layout();this.app.saveNow();
 }
 layout(){
  if(!this.room||this.room==='tummy')return;if(this.emotions.active)this.machine.end('resize');this.finishTool(null,true);this.scene.tweens.killTweensOf(this.roomPan);this.roomPan.value=0;delete this.scene.background.petBaseX;const s=this.scene,w=s.scale.width,h=s.scale.height,src=s.background.texture.getSourceImage(),scale=Math.max(w/src.width,h/src.height);s.background.setOrigin(.5).setPosition(w/2,h/2).setDisplaySize(src.width*scale,src.height*scale);
  const fitted=Math.min(1.24,(h-390)/235,(w-24)/300),base=Math.max(.58,this.room==='bathroom'&&h<750?Math.min(fitted,(w-96)/280):fitted);this.baseScale=base;s.home={x:w*.5-12,y:Math.max(188+128*base,Math.min(h*.53,h-215-102*base)),scale:base};
  if(this.room==='bedroom'){const bedBottom=Math.min(h*.63,h-285)+w*.25;s.home.y=Math.max(188+120*base,Math.min(bedBottom-100*base,h-206-110*base));}
  this.scene.stopFlight();this.scene.interaction={phase:'pet-room-enter'};this.scene.tweens.add({targets:s.bird,x:s.home.x,y:s.home.y,scaleX:base,scaleY:base,duration:this.app.save.settings.reducedMotion?100:420,ease:'Sine.inOut',onComplete:()=>{s.interaction=null;}});
  for(const p of this.props)p.destroy();this.props=[];
  const prop=(key,x,y,width,height,depth=3)=>{const p=s.add.image(x,y,key).setDisplaySize(width,height).setDepth(depth);this.props.push(p);return p;};
  if(this.room==='bathroom'){if(!this.bubbles.length)for(let i=0;i<Math.ceil(care(this.app.save).bath.lather*14);i++)this.makeFoam({x:8+(i%4)*17,y:12+Math.floor(i/4)*17});
   this.toilet=prop('pet-toilet',w*.22,Math.min(h*.61,h-246),w*.4,w*.46);this.shower=prop('pet-shower',w-30-w*.135,h*(h>=750?.32:.47),w*.5,w*.56);this.soap=prop('pet-soap',w*.9,Math.max(200,Math.min(h*.28,h-245)),50,42);this.towel=prop('pet-towel',w*.12,Math.max(200,Math.min(h*.28,h-245)),48,55);this.mirror=prop('pet-mirror',w*.18,h*.32,58,90);
  }else if(this.room==='bedroom'){
   this.bed=prop('v2-bed',w*.45,Math.min(h*.63,h-285),w*.78,w*.5);const bedSource=this.bed.texture.getSourceImage();this.bedCover=prop('v2-bed',w*.45,Math.min(h*.63,h-285),w*.78,w*.5,9).setCrop(0,bedSource.height*.55,bedSource.width,bedSource.height*.45).setVisible(false);this.lamp=prop('v2-lamp',w*.85,Math.max(222,h*.36),60,100);this.night=s.add.rectangle(0,0,w,h,0x0c143a,1).setAlpha(0).setOrigin(0).setDepth(4);this.props.push(this.night);this.lampGlow=prop('magic-glow',w*.83,h*.4,180,180,5).setAlpha(.2);
  }else if(this.room==='wardrobe'){
   this.mirror=prop('pet-mirror',w*.74,h*.4,w*.45,h*.43);this.reflection=s.add.container(w*.74,h*.41).setDepth(4).setScale(-.55,.55).setAlpha(.55);this.props.push(this.reflection);this.reflectedParts=[s.leftWing,s.rightWing,this.rig.tail,s.body,s.head,...this.rig.feet,s.sleep,this.rig.hat,this.rig.glasses].map(source=>{const image=s.add.image(0,0,source.texture.key);this.reflection.add(image);return{source,image};});
   if(this.app.save.adventureProgress.babyOwned||this.app.save.inventory.some(e=>e.id==='dino-egg'&&e.stage>=3))this.owned=prop('pet-owned-baby',w*.12,h*.55,52,58);
  }
 }
 bindTouchPlane(){
  const plane=document.getElementById('pet-touch-plane');if(!plane)return;
  plane.innerHTML='<button id="pet-body-touch" aria-label="المس العصفور"></button>';const button=plane.firstElementChild;button.style.touchAction='none';
  button.onpointerdown=e=>{if(this.tool){this.startTool(button,this.tool,e,false);return;}if(e.button>0||this.inputOwner!=null)return;const p=this.point(e),region=this.rig.region(p.x,p.y);if(!this.gestures.start(e.pointerId,region,p.x,p.y,this.scene.time.now))return;e.preventDefault();button.setPointerCapture(e.pointerId);};
  button.onpointermove=e=>{if(this.dragState){this.moveTool(e);return;}const p=this.point(e),g=this.gestures.move(e.pointerId,p.x,p.y,this.scene.time.now);if(g?.kind==='stroke'){if(this.machine.active?.type!=='stroke'){this.begin('stroke',2000,{region:g.region});this.sounds.play('coo');}this.machine.active.until=this.scene.time.now+1100;}if(g?.kind==='tail-drag'&&this.machine.active?.type!=='tail')this.touch('tail');};
  button.onpointerup=e=>{if(this.dragState){this.finishTool(e);return;}const g=this.gestures.end(e.pointerId,this.scene.time.now);if(!g)return;if(g.tumble)this.touch('tumble');else if(g.kind==='tap')this.touch(g.region);else if(g.kind==='hold')this.touch('stroke',g.region);};
  button.onpointercancel=button.onlostpointercapture=e=>{this.finishTool(e,true);this.gestures.cancel();};
 }
 point(e){return canvasMap(this.scene).fromClient(e.clientX,e.clientY);}
 touch(region,part){
  if(care(this.app.save).sleeping){sleepPet(this.app.save,false);this.app.saveNow();}
  this.begin(region==='head'||region==='face'?'poke':region,region==='tumble'?2000:1600,{region:part||region});this.sounds.prime();this.sounds.play(region==='stroke'?'coo':region==='belly'?'laugh':region==='tail'?'discomfort':region.includes('foot')?'annoyed':'surprise');
  if(region==='tumble')this.message('');
 }
 toggleVoice(){if(this.voice.enabled){this.voice.stop();return;}if(care(this.app.save).sleeping){sleepPet(this.app.save,false);this.app.saveNow();}this.machine.end();this.clearEffects();this.app.voice.stop();this.scene.game.sound.stopAll();this.app.stopEffects?.();this.sounds.stopAll();this.voice.toggle();}
 activity(key){if(this.inputOwner!=null)return;if(key==='parent-sad'||key==='parent-celebrate'){this.emotions.start(key.slice(7));return;}
  if(['soap','towel'].includes(key)){this.tool=this.tool===key?null:key;this.message(key==='soap'?'اسحب الصابون على الريش':'اسحب الفوطة وننشّف الريش');return;}
  const s=this.scene,w=s.scale.width,h=s.scale.height,p=care(this.app.save);this.sounds.prime();if(!['lamp','bed'].includes(key)&&p.sleeping)sleepPet(this.app.save,false);this.app.saveNow();
  if(key==='flush'){this.flush();return;}if(key==='water'){this.tool=null;this.voice.stop();this.water=!this.water;if(this.water){this.begin('shower',120000);this.message('المياه شغالة. نغسل الريش براحتنا!');}else{this.machine.end();s.returnHome();}this.sounds.stopToken(this.waterLoop);if(this.water)this.sounds.play('splash');this.waterLoop=this.water?this.sounds.play('shower',{loop:true,ambient:true,volume:.55}):null;return;}
  if(key==='stretch')sleepPet(this.app.save,false);if(key==='lamp'||key==='bed'){
   if(p.sleeping||!p.lamp){sleepPet(this.app.save,false);this.begin('stretch',2300);this.sounds.play('lamp');this.sounds.stopToken(this.snoreLoop);this.sounds.play('yawn');s.returnHome();this.app.saveNow();}
   else{p.lamp=false;this.app.saveNow();this.begin('settle',2200);this.sounds.play('lamp');this.sounds.play('yawn');this.movingUntil=s.time.now+1100;s.tweens.killTweensOf(s.bird);s.tweens.add({targets:s.bird,x:this.bed.x-w*.02,y:this.bed.y-36*s.home.scale,duration:this.app.save.settings.reducedMotion?150:1100,ease:'Sine.inOut'});this.later(1700,()=>{sleepPet(this.app.save,true);this.machine.end('sleep');this.scene.interaction={phase:'sleep'};this.snoreLoop=this.sounds.play('snore',{loop:true,ambient:true,volume:.42});this.app.saveNow();});}return;
  }
  this.begin(key,key==='visitor'?7200:key==='phone'?6500:key==='toilet'?5000:4200);if(key==='stretch')this.sounds.play('yawn');
  if(key==='milk'){
   const carton=this.effect('food-milk',75,15,48,56,true),glass=this.effect('pet-glass',-45,44,36,48,true);glass.alpha=.25;this.held={kind:'milk',image:carton};this.drinkGlass=glass;this.scene.tweens.add({targets:carton,angle:-65,duration:700,yoyo:true,hold:800});this.later(650,()=>{this.sounds.play('pour');const stream=s.add.graphics().lineStyle(4,0xfff6e7,.9).lineBetween(42,24,-43,22);s.bird.add(stream);this.effects.push(stream);this.scene.tweens.add({targets:glass,alpha:1,duration:800});this.pourStream=stream;});this.later(2000,()=>{carton.alpha=0;this.pourStream?.destroy();this.scene.tweens.add({targets:glass,x:43,y:10,angle:-20,duration:500});this.sounds.play('drink');});this.later(2700,()=>this.sounds.play('swallow'));this.later(3000,()=>{const moustache=this.effect('pet-cream',48,-6,35,14,true);this.held={kind:'milk-face',image:moustache};this.sounds.play('happy');});
  }else if(key==='pie'){
   const pie=this.effect('pet-pie',-60,h*.45,88,65);this.scene.tweens.add({targets:pie,x:s.bird.x+35*s.bird.scaleX,y:s.bird.y-25*s.bird.scaleY,angle:230,duration:600,onComplete:()=>{pie.visible=false;this.sounds.play('squeak');this.cream=this.effect('pet-cream',34,-30,105,70,true);this.scene.tweens.add({targets:this.cream,displayHeight:83,duration:1200});}});this.later(2700,()=>{if(this.cream){const wipe=this.effect('v2-wing-right',88,-15,68,74,true).setAngle(-25);this.scene.tweens.add({targets:wipe,x:8,y:-24,angle:30,duration:420,yoyo:true});this.scene.tweens.add({targets:this.cream,alpha:0,x:62,duration:700});}this.sounds.play('chirp');});
  }else if(key==='scratch'){
   this.move(w*.48,s.home.y-12);this.later(650,()=>{this.sounds.play('scratch');const g=s.add.graphics().setDepth(18);this.effects.push(g);const scratch={progress:0};s.tweens.add({targets:scratch,progress:1,duration:650,onUpdate:()=>{if(!g.scene)return;g.clear();const m=s.bird.getWorldTransformMatrix();for(let i=0;i<3;i++){const from=m.transformPoint(-4+i*7,66),to=m.transformPoint(5+i*7,66+20*scratch.progress);g.lineStyle(2,0xc9f3ff,.8).lineBetween(from.x,from.y,to.x,to.y);}}});this.scene.tweens.add({targets:g,alpha:0,delay:1400,duration:1100});});
  }else if(key==='phone'){
   const phone=this.effect('pet-phone',75,20,45,67,true);this.held={kind:'phone',image:phone};const variant=Math.floor(Math.random()*3);for(let i=0;i<3;i++)this.later(i*320,()=>this.sounds.play('ring'));this.later(1100,()=>this.scene.tweens.add({targets:phone,x:76,y:-18,angle:variant?12:-12,duration:350}));const conversations=[['chirp','coo','chirp','coo','chirp'],['coo','chirp','squeak','chirp','coo'],['chirp','chirp','coo','squeak','coo']];conversations[variant].forEach((sound,i)=>this.later(1700+i*(variant===1?710:650),()=>this.sounds.play(sound)));this.phoneVariant=variant;
  }else if(key==='visitor'){
   const bird=s.add.container(-70,h*.4).setDepth(10),body=s.add.image(0,0,'pet-visitor').setDisplaySize(60,70),left=s.add.image(-20,3,'v2-wing-left').setDisplaySize(37,46).setTint(0xffd447),right=s.add.image(20,3,'v2-wing-right').setDisplaySize(37,46).setTint(0xffd447);bird.add([left,right,body]);this.effects.push(bird);this.visitor={bird,left,right,variant:Math.floor(Math.random()*3)};
   const paths=[[.8,-90,.2,-30],[.2,-130,.8,-65],[.7,-45,.3,-140]],path=paths[this.visitor.variant];bird.x=this.visitor.variant===1?w+70:-70;this.scene.tweens.add({targets:bird,x:w*path[0],y:s.home.y+path[1],duration:1200,ease:'Sine.inOut',onComplete:()=>this.scene.tweens.add({targets:bird,x:w*path[2],y:s.home.y+path[3],duration:1800,yoyo:true,repeat:1,ease:'Sine.inOut'})});this.sounds.play('excited');
  }else if(key==='toilet'){
   const pan=Math.max(0,Math.min(100,(s.background.displayWidth-w)/2-8)),baseX=this.toilet.petBaseX??this.toilet.x;this.panRoom(pan,650);this.move(baseX+12+pan,this.toilet.y+this.toilet.displayHeight*.1-73*s.home.scale);this.message('نقعد شوية، وبعدين السيفون!');this.later(2400,()=>this.flush());
  }else if(key==='flush'){this.flush();}
 }
 flush(){this.sounds.play('flush');const s=this.scene,g=s.add.graphics().setDepth(5);this.effects.push(g);for(let i=0;i<4;i++)g.lineStyle(2,0x7ce7ff,.7).strokeEllipse(this.toilet?.x||80,(this.toilet?.y||s.home.y)-12,35-i*5,12-i*2);s.tweens.add({targets:g,angle:5,alpha:0,duration:700});this.app.saveNow();}
 bindWorldTargets(){const plane=document.getElementById('pet-world-targets');if(!plane)return;const keys=this.room==='bathroom'?['soap','towel','water','toilet']:this.room==='bedroom'?['lamp','bed']:[];plane.innerHTML=keys.map(key=>`<button id="pet-object-${key}" aria-label="${({'water-head':'\u0627\u0644\u0645\u064a\u0627\u0647',soap:'الصابون',towel:'الفوطة',water:'المياه',toilet:'التواليت',lamp:'النور',bed:'السرير'})[key]}" data-world-object="${key}"></button>`).join('');for(const key of keys){const button=document.getElementById('pet-object-'+key);if(['soap','towel'].includes(key))this.bindTool(button,key);else this.bindProp(button,key);}}
 bindProp(button,key){
  button.onpointerdown=e=>{if(this.tool&&touchesBird(this.scene,this.point(e))){button.usedAsTool=true;this.startTool(button,this.tool,e,false);}};
  button.onpointermove=e=>{if(this.dragState?.button===button)this.moveTool(e);};
  button.onpointerup=e=>{if(this.dragState?.button===button)this.finishTool(e);setTimeout(()=>button.usedAsTool=false,0);};
  button.onpointercancel=button.onlostpointercapture=e=>{if(this.dragState?.button===button)this.finishTool(e,true);if(e.type==='pointercancel')button.usedAsTool=false;};
  button.onclick=e=>{if(button.usedAsTool){button.usedAsTool=false;e.preventDefault();return;}const point=this.point(e);if(e.detail>0&&touchesBird(this.scene,point))this.touch(this.rig.region(point.x,point.y)||'belly');else this.activity(key);};
 }
 bindTool(button,key){button.style.touchAction='none';button.onclick=e=>e.preventDefault();button.onpointerdown=e=>this.startTool(button,key,e,true);button.onpointermove=e=>this.moveTool(e);button.onpointerup=e=>this.finishTool(e);button.onpointercancel=button.onlostpointercapture=e=>this.finishTool(e,true);}
 startTool(button,key,e,selectOnTap){
  if(e.button>0||this.inputOwner!=null)return;e.preventDefault();this.gestures.cancel();this.voice.stop();this.scene.stopFlight();this.sounds.prime();
  const previous=this.tool;this.tool=key;if(this.water){this.water=false;this.sounds.stopToken(this.waterLoop);}this.message(key==='soap'?'الصابون على الريش، وبعده نشطف':'الفوطة تنشّف الريش');const point=this.point(e),map=canvasMap(this.scene);this.inputOwner=e.pointerId;this.dragState={id:e.pointerId,key,previous,button,start:point,last:point,moved:false,selectOnTap,offset:24/map.sy};
  button.setPointerCapture(e.pointerId);button.dataset.picked='true';document.getElementById('shell').classList.add('pet-dragging');this[key]?.setVisible(false);
  this.toolGhost=this.scene.add.image(point.x,point.y-24/map.sy,'pet-'+key).setDisplaySize(64/map.sx,64/map.sy).setDepth(40);
 }
 moveTool(e){
  const d=this.dragState;if(!d||e.pointerId!==d.id)return;e.preventDefault();
  const events=e.getCoalescedEvents?.();for(const event of events?.length?events:[e]){
   const point=this.point(event),contact={x:point.x,y:point.y-d.offset},previous={x:d.last.x,y:d.last.y-d.offset};
   if(Math.hypot(point.x-d.start.x,point.y-d.start.y)>6)d.moved=true;
   if(d.moved){const swept=sweptContact(previous,contact,p=>touchesBird(this.scene,p,14/canvasMap(this.scene).sx));this.useTool(d.key,swept.point,swept.distance);}
   d.last=point;this.toolGhost?.setPosition(contact.x,contact.y);
  }
 }
 finishTool(e,cancelled=false){
  const d=this.dragState;if(!d||(e&&d.id!==e.pointerId))return;this.dragState=null;if(['wash','dry'].includes(this.machine.active?.type))this.machine.active.until=this.scene.time.now+550;this.inputOwner=null;if(cancelled)this.tool=d.previous;this[d.key]?.setVisible(true);d.button.dataset.picked='false';this.toolGhost?.destroy();this.toolGhost=null;document.getElementById('shell')?.classList.remove('pet-dragging');
  try{if(d.button.hasPointerCapture(d.id))d.button.releasePointerCapture(d.id);}catch{}this.app.saveNow();if(!cancelled&&!d.moved&&d.selectOnTap){this.tool=d.previous;this.activity(d.key);}
 }
 makeFoam(local){const foam=this.scene.add.image(local.x,local.y,'pet-foam').setDisplaySize(35,23).setAlpha(.9);this.rig.awakeGroup.add(foam);this.bubbles.push(foam);}
 useTool(key,point,distance=0){
  if(distance<=0)return;if(care(this.app.save).sleeping)sleepPet(this.app.save,false);
  const change=bathContact(this.app.save,key==='soap'?{soap:distance/Math.max(.6,this.scene.bird.scaleX)}:{towel:distance/Math.max(.6,this.scene.bird.scaleX)});
  if(this.machine.active?.type!==(key==='soap'?'wash':'dry'))this.begin(key==='soap'?'wash':'dry',1600);this.machine.active.until=this.dragState?Infinity:this.scene.time.now+1000;
  if(!this.lastWash||this.scene.time.now-this.lastWash>1400){this.sounds.play(key==='soap'?'scrub':'towel');this.lastWash=this.scene.time.now;}
  if(key==='soap'&&change.lather){const local=this.rig.awakeGroup.getWorldTransformMatrix().applyInverse(point.x,point.y);while(this.bubbles.length<Math.ceil(care(this.app.save).bath.lather*14)){const i=this.bubbles.length;this.makeFoam({x:local.x+(i%3-1)*9,y:local.y+Math.floor(i%6/3)*8});}}
  this.wet=care(this.app.save).bath.wetness;if(!this.lastCarePersist||this.scene.time.now-this.lastCarePersist>600){this.lastCarePersist=this.scene.time.now;this.app.saveNow();}
 }
 poseOptions(time){const p=care(this.app.save),a=this.machine.current(time),options={petRoom:this.room!=='tummy',explicitSleep:true,resting:p.sleeping,petAction:a,voicePhase:this.voicePhase,talkLevel:this.talkLevel||0,petBlink:p.sleeping||a?.type==='stroke'};if(isParentEmotion(a?.type)){options.resting=false;options.petBlink=false;}if(a)options.instant={feeling:a.type==='stroke'?'happy':'curious',weight:1};return options;}
 update(time,delta=16){
  if(this.disposed)return;const modal=document.getElementById('shell').dataset.modal==='true';playCare(this.app.save,delta/1000,{active:!modal&&!document.hidden&&!!this.machine.active&&!isParentEmotion(this.machine.active.type),dirty:['pie','scratch','visitor','walk'].includes(this.machine.active?.type)});const p=care(this.app.save),a=this.machine.current(time),s=this.scene,t=time/1000,calm=this.app.save.settings.reducedMotion;
  this.refreshLook();if(this.room==='bedroom'||s.sleep.alpha>.001)s.sleep.setDisplaySize(160,110*(1+(calm?0:Math.sin(time*.002)*.008))).setY(15);
  if(this.room==='tummy'){
  if(time<(this.movingUntil||0)&&!calm){s.leftWing.angle=-8+Math.sin(t*18)*30;s.rightWing.angle=-s.leftWing.angle;}if(a){const elapsed=time-a.started;if(['stroke','wash'].includes(a.type)){s.head.angle=this.rig.gaze.x*7-2;s.leftWing.angle=-28;s.rightWing.angle=28;}
   if(['poke','belly'].includes(a.type)){s.head.angle=Math.sin(elapsed*.015)*8*Math.exp(-elapsed/700);s.bird.angle=0;}
   if(['tail','left-foot','right-foot','stretch','dry'].includes(a.type)&&!calm){s.leftWing.angle=-10+Math.sin(t*15)*27;s.rightWing.angle=-s.leftWing.angle;}
   if(a.type==='tumble')s.bird.angle=this.motion.angle;
   if(a.type==='listening'){s.head.angle=12;s.leftWing.angle=53;s.rightWing.angle=22;}
   if(a.type==='speaking'||a.type==='phone'){s.head.angle=Math.sin(t*(a.type==='phone'?9+(this.phoneVariant||0)*3:12))*(this.talkLevel||.5)*9;s.leftWing.angle=-20+Math.sin(t*7)*8;}
   if(a.type==='pie'&&elapsed>2600&&elapsed<3550)s.rightWing.alpha=0;
   if(a.type==='milk'){s.rightWing.angle=-60;s.leftWing.angle=25;}
   if(a.type==='toilet'){s.head.angle=Math.sin(t*3)*5;}
  }
  }
  if(a){const elapsed=time-a.started,head=s.head,put=(image,x,y,angle=0)=>{if(!image?.scene)return;const r=head.rotation;image.setPosition(head.x+Math.cos(r)*x-Math.sin(r)*y,head.y+Math.sin(r)*x+Math.cos(r)*y).setRotation(r+angle);};if(a.type==='milk'&&elapsed>2500)put(this.drinkGlass,32,-2,-.25);if(a.type==='milk'&&this.held?.kind==='milk-face')put(this.held.image,30,-8);if(a.type==='phone'&&elapsed>1500)put(this.held?.image,65,-30,.12);}
  if(this.visitor){const v=this.visitor;v.left.angle=Math.sin(t*12)*12;v.right.angle=-v.left.angle;const framed=this.framePoint(v.bird.x-55,v.bird.y+35),targetX=framed.x,targetY=framed.y;s.bird.x+=(targetX-s.bird.x)*(1-Math.exp(-delta/600));s.bird.y+=(targetY-s.bird.y)*(1-Math.exp(-delta/600));this.rig.gaze.x=Math.sign(v.bird.x-s.bird.x);}
  if(this.water&&this.room==='bathroom'){const nozzle={x:this.shower.x-this.shower.displayWidth*.2,y:this.shower.y-this.shower.displayHeight*.22},jet={x:s.bird.x+20*s.bird.scaleX,y:s.bird.y+65*s.bird.scaleY},surfaceY=s.bird.y-35*s.bird.scaleY,progress=Math.max(0,Math.min(1,(surfaceY-nozzle.y)/Math.max(1,jet.y-nozzle.y))),surface={x:nozzle.x+(jet.x-nozzle.x)*progress,y:surfaceY};const bathing=bathContact(this.app.save,{water:touchesBird(s,surface,10)?delta/1000:0});this.wet=p.bath.wetness;if(bathing.rinse>0&&(!this.lastRinseSound||time-this.lastRinseSound>4000)){this.sounds.play('rinse',{volume:.45});this.lastRinseSound=time;}
   if(!this.lastDrop||time-this.lastDrop>90){this.lastDrop=time;const drop=s.add.image(this.shower.x-this.shower.displayWidth*.2+(Math.random()-.5)*22,this.shower.y-this.shower.displayHeight*.22,'pet-water-bead').setDisplaySize(6,10).setDepth(14);s.tweens.add({targets:drop,x:jet.x+(Math.random()-.5)*12,y:jet.y,alpha:0,duration:550,onComplete:()=>drop.destroy()});}
   while(this.bubbles.length>Math.ceil(p.bath.lather*14))this.bubbles.shift().destroy();for(const foam of this.bubbles)foam.setAlpha(.35+p.bath.lather*.65);
  }
  if(this.room==='bedroom'&&this.night){if(!modal&&fullyRested(this.app.save)){sleepPet(this.app.save,false);this.begin('stretch',2200);this.sounds.stopToken(this.snoreLoop);this.sounds.play('yawn');s.returnHome();this.app.saveNow();}const nightTarget=p.lamp?0:.58;this.night.alpha+=(nightTarget-this.night.alpha)*.045;this.bedCover.visible=p.sleeping||this.rig.restPose>.002;this.bedCover.alpha=this.bedCover.visible?.95:0;this.lampGlow.alpha=p.lamp?.3:.025;for(const part of [s.body,s.head,s.leftWing,s.rightWing,s.sleep,...this.rig.feet,this.rig.hat,this.rig.glasses])part.setTint(p.lamp?0xffffff:0xbecdf1);if(p.sleeping){s.sleep.setDisplaySize(160,110*(1+(calm?0:Math.sin(time*.002)*.008))).setY(15);const settle=1-Math.exp(-Math.min(delta,50)/120);s.bird.x+=(this.bed.x-s.scale.width*.02-s.bird.x)*settle;s.bird.y+=(this.bed.y-36*s.home.scale-s.bird.y)*settle;this.scene.interaction={phase:'sleep'};if(!modal&&(!this.snoreLoop||this.snoreLoop.cancelled))this.snoreLoop=this.sounds.play('snore',{loop:true,ambient:true,volume:.42});}}
  const performance=petPerformance(a?.type||'idle',a?time-a.started:0,a?a.until-a.started:2000);
  if(this.room!=='tummy'){
   const blend=1-Math.exp(-Math.min(delta,50)/160),tilt=calm?0:performance.head;
   this.joints.head+=(tilt-this.joints.head)*blend;s.bird.angle=0;s.body.setPosition(0,0);s.head.setPosition(10.8,11.88+(calm?0:Math.sin(t*1.8)*.45));s.head.angle=this.joints.head;
   s.leftWing.angle=-9+(calm?0:Math.sin(t*1.8)*.7)+performance.left;s.rightWing.angle=9-(calm?0:Math.sin(t*1.8)*.7)+performance.right;
  }
  this.rig.update(time,{petRoom:this.room!=='tummy',petAction:a,voicePhase:this.voicePhase,talkLevel:this.talkLevel||0,sleeping:p.sleeping&&!isParentEmotion(a?.type),wetness:p.bath.wetness,petBlink:performance.closed||p.sleeping&&!isParentEmotion(a?.type)});

  if(this.room==='wardrobe')for(const {source,image}of this.reflectedParts||[]){image.setTexture(source.texture.key).setOrigin(source.originX,source.originY).setDisplaySize(source.displayWidth,source.displayHeight).setPosition(source.x+(source===s.sleep?0:this.rig.awakeGroup.x),source.y+(source===s.sleep?0:this.rig.awakeGroup.y)).setRotation(source.rotation).setAlpha(source.alpha).setVisible(source.visible);}
  this.emotions.update(time);this.syncUI();if(time-this.lastSave>10000){this.lastSave=time;this.app.saveNow();}
  const d=document.getElementById('shell').dataset;d.petAction=a?.type||'idle';d.petVoice=this.voicePhase||'off';d.petEnergy=String(Math.round(p.energy));d.petClean=String(Math.round(p.cleanliness));d.petSleeping=String(p.sleeping);d.petWet=String(p.bath.wetness);d.petLather=String(p.bath.lather);d.petWater=String(this.water);d.petDrag=String(this.inputOwner!=null);d.petRegions=JSON.stringify(this.regionCenters());
 }
 regionCenters(){const root=this.scene.bird,m=this.rig.awakeGroup.getWorldTransformMatrix(),feet=this.rig.feet;return Object.fromEntries([['head',12,-74],['face',34,-30],['belly',24,42],['left-foot',feet[0].x,feet[0].y],['right-foot',feet[1].x,feet[1].y],['tail',-62,55]].map(([key,x,y])=>{let px=x,py=y;if(['head','face'].includes(key)){const head=this.scene.head,a=head.rotation,dx=x-10.8,dy=y-11.88;px=head.x+Math.cos(a)*dx-Math.sin(a)*dy;py=head.y+Math.sin(a)*dx+Math.cos(a)*dy;}const p=m.transformPoint(px,py);return[key,{x:p.x,y:p.y}];}));}
 syncUI(){const map=canvasMap(this.scene),p=care(this.app.save);for(const [key,object]of Object.entries({lamp:this.lamp,bed:this.bed,soap:this.soap,towel:this.towel,water:this.shower,toilet:this.toilet})){const n=document.getElementById('pet-object-'+key);if(!n||!object?.scene)continue;const width=key==='lamp'?64:key==='bed'?80:56,height=key==='lamp'?96:56,cx=object.x+(key==='bed'?-object.displayWidth*.34:key==='water'?object.displayWidth*.27:0),cy=object.y+(key==='bed'?object.displayHeight*.28:key==='water'?object.displayHeight*.22:0);const hud=map.toHUD(cx,cy);n.hidden=hud.x<width/2||hud.x>document.getElementById('shell').clientWidth-width/2||hud.y<height/2||hud.y>document.getElementById('shell').clientHeight-height/2;Object.assign(n.style,{left:(hud.x-width/2)+'px',top:(hud.y-height/2)+'px',width:width+'px',height:height+'px'});}const e=document.getElementById('pet-energy'),c=document.getElementById('pet-clean');if(e)e.value=p.energy;if(c)c.value=p.cleanliness;const mic=document.getElementById('pet-mic');if(mic){mic.setAttribute('aria-pressed',String(this.voice.enabled));mic.dataset.phase=this.voicePhase||'off';const span=mic.querySelector('span');if(span)span.textContent=microphoneLabel(this.voicePhase,this.voice.enabled);}
  for(const n of document.querySelectorAll('[data-pet-action]'))n.dataset.selected=String(n.dataset.petAction===this.tool||(n.dataset.petAction==='water'&&this.water));const b=document.getElementById('pet-body-touch');if(b){const s=this.scene,root=s.bird,w=300*Math.abs(root.scaleX)*map.sx,h=220*Math.abs(root.scaleY)*map.sy,center=map.toHUD(root.x,root.y);Object.assign(b.style,{left:(center.x-w/2)+'px',top:(center.y-h/2)+'px',width:w+'px',height:h+'px'});}
 }
 dispose(){
  if(this.disposed)return;this.disposed=true;
  // External subscriptions are released first, even after Phaser destroyed scene objects.
  this.scene.game.events.off('modal',this.modalCancel);this.scene.game.events.off('gaze',this.gaze);document.removeEventListener('visibilitychange',this.cancel);window.removeEventListener('pagehide',this.cancel);
  this.emotions.dispose();this.voice.dispose();this.machine.end();this.clearEffects();this.sounds.dispose();this.rig.dispose();this.toolGhost?.destroy();this.props.forEach(p=>p.destroy());this.bubbles.forEach(b=>b.destroy());this.app.saveNow();
 }
}
