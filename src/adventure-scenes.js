import {BirdAnimator} from './bird-animation.js';
import {roomZones} from './ui-layout.js';
import Phaser from 'phaser';
import {powers,groups} from './domain.js';
import {checkpoints,startRun,checkpointRun,collectStar,releaseKnot,finishRun,eggProgress,islandPlatforms,ISLAND} from './adventure-domain.js';

export const adventureTextures=['ground','log','palms','fern','vines','river','dino-idle','dino-happy','egg-0','egg-1','egg-2','baby','portal','left','right','jump','pause','assist','touch'];
export function loadAdventure(scene){const base=import.meta.env.BASE_URL;for(const group of groups)if(!scene.textures.exists(`game-ui-${group}`))scene.load.image(`game-ui-${group}`,`${base}assets/gameplay/ui/${group}.webp`);for(const key of adventureTextures)if(!scene.textures.exists(`ad-${key}`))scene.load.image(`ad-${key}`,`${base}assets/adventure/${key}.webp`);if(!scene.textures.exists('ad-idle'))scene.load.image('ad-idle',`${base}assets/hero-idle.png`);if(!scene.textures.exists('ad-blink'))scene.load.image('ad-blink',`${base}assets/hero-blink.png`);if(!scene.cache.audio.exists('ad-music'))scene.load.audio('ad-music',`${base}assets/adventure/jungle-music.wav`);if(!scene.textures.exists('ad-jungle'))scene.load.image('ad-jungle',`${base}assets/jungle.webp`);for(let i=0;i<4;i++)if(!scene.textures.exists(`ad-run-${i}`))scene.load.image(`ad-run-${i}`,`${base}assets/hero-run-${i}.png`);}
function cover(scene,key){const im=scene.add.image(scene.scale.width/2,scene.scale.height/2,key),src=im.texture.getSourceImage(),s=Math.max(scene.scale.width/src.width,scene.scale.height/src.height);return im.setDisplaySize(src.width*s,src.height*s);}
function sparkle(scene,x,y,n=8){if(scene.app.save.settings.reducedMotion)return;for(let i=0;i<n;i++){const p=scene.add.image(x,y,'v2-star').setDisplaySize(6,6).setDepth(40);scene.tweens.add({targets:p,x:x+Math.cos(i/n*6.28)*40,y:y+Math.sin(i/n*6.28)*35,alpha:0,duration:650,onComplete:()=>p.destroy()});}}
class BirdCompanion{
 constructor(scene){this.scene=scene;this.root=scene.add.container().setDepth(21);this.left=scene.add.image(-55,10,'v2-wing-left').setDisplaySize(95,105).setOrigin(.85,.65);this.right=scene.add.image(55,10,'v2-wing-right').setDisplaySize(95,105).setOrigin(.15,.65);this.body=scene.add.image(0,0,'rig-bird-body-idle').setDisplaySize(180,198);this.head=scene.add.image(0,20,'rig-bird-head-idle').setOrigin(.5,.61).setDisplaySize(180,198);this.sleep=scene.add.image(0,28,'v2-bird-sleep').setDisplaySize(190,130).setVisible(false);this.root.add([this.left,this.right,this.body,this.head,this.sleep]);this.animator=new BirdAnimator(scene,{root:this.root,left:this.left,right:this.right,body:this.body,head:this.head,sleep:this.sleep});}
 update(time,x,y,scale,calm){const pose=this.animator.update(time,this.scene.app.birdState(),{flying:true,calm});this.root.setPosition(x+(calm?0:pose.x*scale),y+(calm?0:pose.y*scale)).setScale(scale);}
}
export class NightPortal extends Phaser.Scene{
 constructor(){super('Portal');}
 preload(){loadAdventure(this);}
 create(){this.app=this.game.registry.get('app');this.background=cover(this,'v2-room');this.shade=this.add.rectangle(0,0,this.scale.width,this.scale.height,0x111b55,.58).setOrigin(0);this.window=this.add.image(0,0,'ad-jungle');this.mask=this.make.graphics({add:false});this.window.setMask(this.mask.createGeometryMask());this.arch=this.add.image(0,0,'ad-portal');this.bird=new BirdCompanion(this);this.motes=Array.from({length:18},(_,i)=>({p:this.add.image(0,0,'v2-star').setDisplaySize(5+i%3,5+i%3),phase:i/18}));this.layout();this.scale.on('resize',this.layout,this);this.app.sceneReady('Portal');this.app.voice.play('portalPreview');this.events.once('shutdown',()=>{this.scale.off('resize',this.layout,this);this.mask.destroy();});}
 layout(){const w=this.scale.width,h=this.scale.height,src=this.background.texture.getSourceImage(),s=Math.max(w/src.width,h/src.height);this.background.setPosition(w/2,h/2).setDisplaySize(src.width*s,src.height*s);this.shade.setSize(w,h);this.archHeight=Math.min(h*.47,w*1.38,h-356);this.archY=h/2+6;this.arch.setPosition(w/2,this.archY).setDisplaySize(this.archHeight*.67,this.archHeight);this.window.setPosition(w/2,this.archY).setDisplaySize(this.archHeight*1.2,this.archHeight*.88);this.mask.clear().fillStyle(0xffffff).fillEllipse(w/2,this.archY,this.archHeight*.47,this.archHeight*.78);}
 update(time){const w=this.scale.width,h=this.scale.height,calm=this.app.save.settings.reducedMotion,active=this.app.save.adventureProgress.unlockedIds?.includes(ISLAND);this.arch.setTint(active?0xffffff:0xdad9ff);this.bird.update(time,w*.77,this.archY+this.archHeight*.36,w/390*.30,calm);for(const{p,phase}of this.motes){p.visible=!calm;const t=(time*.00005+phase)%1,a=t*6.28;p.setPosition(w/2+Math.cos(a)*this.archHeight*.32,this.archY+Math.sin(a)*this.archHeight*.45).setAlpha(active?.4+Math.sin(a)*.25:.2);}}
}
export class DinosaurIsland extends Phaser.Scene{
 constructor(){super('DinosaurIsland');}
 preload(){loadAdventure(this);}
 create(){
  this.app=this.game.registry.get('app');this.run=startRun(this.app.save);this.powerGroups=powers(this.app.save).groups;this.factor=this.scale.width/390;const s=this.factor,w=this.scale.width,h=this.scale.height;this.groundY=h*(h<700?.76:.73);this.inputState={left:false,right:false,jump:false};this.paused=false;this.rescuing=false;this.returning=false;this.lastInput=this.time.now;this.lastSave=this.time.now;this.jumpBuffer=0;this.coyoteUntil=0;this.guideUntil=0;this.rescueFinishing=false;this.oldWidth=w;this.oldHeight=h;
  this.bg=this.add.tileSprite(0,0,w,h,'ad-jungle').setOrigin(0).setScrollFactor(0).setDepth(0);this.bg.setTileScale(h/1024);
  this.palms=[];for(let i=0;i<17;i++)this.palms.push(this.add.image(i*750*s+250*s,this.groundY+35*s,'ad-palms').setOrigin(.5,1).setDisplaySize(270*s,300*s).setScrollFactor(.58).setAlpha(.8).setDepth(2));
  this.water=[];for(let x=3300;x<6100;x+=500)this.water.push(this.add.image(x*s,this.groundY+48*s,'ad-river').setOrigin(0).setDisplaySize(600*s,140*s).setDepth(3));
  this.platforms=islandPlatforms().map(p=>{const x=p.x*s,width=p.width*s,y=this.groundY+p.dy*s,image=this.add.image(x,y,`ad-${p.kind}`).setOrigin(0).setDisplaySize(width,(p.kind==='log'?55:110)*s).setDepth(5),zone=this.add.zone(x+width/2,y+13*s,width,12*s);this.physics.add.existing(zone,true);zone.body.checkCollision.left=false;zone.body.checkCollision.right=false;zone.body.checkCollision.down=false;return{...p,x,width,y,image,zone,top:y+7*s};});
  for(let x=400;x<10800;x+=700)this.add.image(x*s,this.groundY+100*s,'ad-fern').setOrigin(.5,1).setDisplaySize(150*s,145*s).setDepth(24).setScrollFactor(1.05);
  const checkpoint=checkpoints[this.run.checkpoint]||100;
  this.actor=this.add.zone(checkpoint*s,this.groundY-100*s,38*s,112*s);this.physics.add.existing(this.actor);this.actor.body.setGravityY(1600*s).setMaxVelocity(240*s,900*s);this.physics.add.collider(this.actor,this.platforms.map(p=>p.zone));
  this.hero=this.add.image(0,0,'ad-run-0').setOrigin(.5,.98).setDepth(20);this.heroHeight=190*s;this.shadow=this.add.image(0,0,'contact-shadow').setDisplaySize(85*s,14*s).setDepth(6).setAlpha(.42);this.bird=new BirdCompanion(this);
  this.starNodes=[];for(let i=0;i<30;i++){const x=(340+i*315)*s,p=this.platforms.find(p=>x>=p.x&&x<=p.x+p.width)||this.platforms.find(p=>p.x>x)||this.platforms.at(-1),y=p.y-(i%3===1?150:75)*s;const image=this.add.image(x,y,'v2-star').setDisplaySize(34*s,34*s).setDepth(12).setVisible(!this.run.stars.includes(i));this.starNodes.push({id:i,x,y,image});}
  this.dino=this.add.image(10200*s,this.groundY+4*s,'ad-dino-idle').setOrigin(.5,.93).setDisplaySize(155*s,155*s).setDepth(18);this.vines=this.add.image(10200*s,this.groundY+12*s,'ad-vines').setOrigin(.5,1).setDisplaySize(190*s,210*s).setDepth(22);this.knots=[[-67,-126],[66,-110],[0,-190]].map(([x,y],i)=>({x:(10200+x)*s,y:this.groundY+y*s+(i===2?(h<700?4:0):(h<700?20:12))}));if(h<560){this.knots[2].y=Math.max(252,this.knots[2].y);for(const i of[0,1])this.knots[i].y=Math.max(this.knots[2].y+68,this.knots[i].y);}
  this.friendly=this.add.image(2140*s,this.groundY-38*s,'ad-baby').setDisplaySize(115*s,115*s).setOrigin(.5,.93).setDepth(7);
  this.cameras.main.setBounds(0,0,11100*s,h);this.cameras.main.startFollow(this.actor,true,.075,1,-w*.12,0);this.cameras.main.roundPixels=false;
  this.keys=this.input.keyboard?.addKeys({left:'LEFT',right:'RIGHT',jump:'SPACE',up:'UP'});this.keyJump=()=>this.control('jump',true);this.input.keyboard?.on('keydown-SPACE',this.keyJump);this.input.keyboard?.on('keydown-UP',this.keyJump);
  this.modalListener=open=>this.setPaused(open);this.game.events.on('modal',this.modalListener);this.scale.on('resize',this.resize,this);
  if(this.app.save.settings.music){this.music=this.sound.add('ad-music',{loop:true,volume:.12});if(this.app.save.settings.audio)this.music.play();}
  this.app.sceneReady('DinosaurIsland');this.app.voice.play('islandWelcome');this.app.emitState('adventure','jungle');
  this.events.once('shutdown',()=>{this.saveCheckpoint();this.music?.destroy();this.game.events.off('modal',this.modalListener);this.scale.off('resize',this.resize,this);this.input.keyboard?.off('keydown-SPACE',this.keyJump);this.input.keyboard?.off('keydown-UP',this.keyJump);document.getElementById('rescue-targets')?.replaceChildren();delete document.getElementById('shell').dataset.adventurePosition;});
 }
 resize(){if(this.oldWidth===this.scale.width&&this.oldHeight===this.scale.height)return;this.saveCheckpoint();this.scene.restart();}
 control(type,on){if(this.paused||this.rescuing)return;this.inputState[type]=on;this.lastInput=this.time.now;if(type==='jump'&&on)this.jumpBuffer=this.time.now+180;}
 setPaused(value){this.paused=value;this.inputState={left:false,right:false,jump:false};this.jumpBuffer=0;this.time.paused=value;this.tweens.timeScale=value?0:1;if(value){this.music?.pause();this.physics.pause();this.saveCheckpoint();this.app.voice.stop();}else{this.physics.resume();if(this.app.save.settings.audio){if(this.music?.isPaused)this.music.resume();else if(this.music&&!this.music.isPlaying)this.music.play();}}}
 saveCheckpoint(){if(this.app){this.app.saveNow();}}
 requestAssist(){if(this.paused||this.rescuing)return;this.guideUntil=this.time.now+9000;this.lastInput=this.time.now;this.hint('العصفور هيساعدك شوية يا يوسف!');this.app.voice.play('islandAssist');sparkle(this,this.actor.x,this.actor.y-70*this.factor);}
 powerBurst(group){if(!this.powerGroups.includes(group)||this.app.save.settings.reducedMotion)return;const p=this.add.image(this.actor.x,this.actor.y-85*this.factor,`game-ui-${group}`).setDisplaySize(25*this.factor,25*this.factor).setDepth(25).setAlpha(.85);this.tweens.add({targets:p,y:p.y-35*this.factor,alpha:0,duration:850,onComplete:()=>p.destroy()});}
 hint(text){const n=document.getElementById('adventure-hint');if(n)n.textContent=text;}
 jump(direction){if(this.paused||this.rescuing)return;this.actor.body.setVelocityY(-620*this.factor);this.jumpDirection=direction;this.coyoteUntil=0;this.jumpBuffer=0;this.app.effect('boing');this.powerBurst('water');this.powerBurst('dairy');}
 returnToCheckpoint(){if(this.returning)return;this.returning=true;this.run.rescues++;this.app.saveNow();this.actor.body.setVelocity(0,0);this.actor.body.setAllowGravity(false);this.hero.alpha=.35;this.hint('العصفور رجّعنا لمكان آمن. نجرب تاني!');this.app.voice.play('islandAssist');this.time.delayedCall(450,()=>{this.actor.setPosition(checkpoints[this.run.checkpoint]*this.factor,this.groundY-140*this.factor);this.actor.body.reset(this.actor.x,this.actor.y);this.actor.body.setAllowGravity(true);this.hero.alpha=1;this.returning=false;if(this.app.save.settings.assist)this.guideUntil=this.time.now+9000;});}
 enterRescue(){if(this.rescuing)return;this.rescuing=true;this.inputState={};this.actor.body.setVelocity(0,0);this.actor.x=10030*this.factor;this.cameras.main.stopFollow();this.cameras.main.scrollX=9900*this.factor;checkpointRun(this.app.save,5);this.app.saveNow();this.hint('المس التلات نجوم وافتح الكرمة لصاحبنا!');this.app.voice.play('islandRescue');this.app.emitState('adventure','rescue');this.syncRescue();}
 syncRescue(){const root=document.getElementById('rescue-targets');if(!root||!this.rescuing)return;root.replaceChildren();this.knots.forEach((p,i)=>{if(this.run.knots.includes(i))return;const b=document.createElement('button');b.id=`rescue-knot-${i}`;b.className='rescue-knot';b.setAttribute('aria-label',`افتح نجمة الكرمة ${i+1}`);b.innerHTML=`<img alt="" src="${this.app.asset('overhaul/star.png')}">`;b.onclick=()=>this.release(i);root.append(b);this.app.positionTarget(b.id,{x:p.x-this.cameras.main.scrollX-28,y:p.y-28,width:56,height:56});});}
 release(index){if(!this.rescuing||this.paused||this.run.knots.includes(index))return;const done=releaseKnot(this.app.save,index);this.app.effect('chirp');sparkle(this,this.knots[index].x,this.knots[index].y);this.vines.alpha=1-this.run.knots.length*.25;this.syncRescue();if(done&&!this.rescueFinishing){this.rescueFinishing=true;finishRun(this.app.save);this.dino.setTexture('ad-dino-happy');this.app.effect('celebrate');this.app.voice.play('islandSaved');this.hint('أحسنت يا يوسف! صاحبنا بقى حر!');this.tweens.add({targets:this.vines,y:this.vines.y-80*this.factor,alpha:0,duration:this.app.save.settings.reducedMotion?0:850});this.time.delayedCall(1800,()=>this.app.navigate('Reward'));}this.app.saveNow();}
 update(time,delta){
  if(!this.actor?.body)return;const s=this.factor,body=this.actor.body,calm=this.app.save.settings.reducedMotion;
  if(!this.paused&&!this.returning&&!this.rescuing){
   const ground=body.blocked.down||body.touching.down;if(ground){this.coyoteUntil=time+110;this.jumpDirection=0;}
   const guided=time<this.guideUntil,dir=this.inputState.left||this.keys?.left.isDown?-1:this.inputState.right||this.keys?.right.isDown||guided?1:0;
   const auto=this.app.save.settings.assist||guided;
   if(dir)this.lastInput=time;
   body.setVelocityX(dir*(ground?50:160)*s);
   if(!ground&&!dir&&this.jumpDirection)body.setVelocityX(this.jumpDirection*160*s);
   if(this.jumpBuffer>time&&time<this.coyoteUntil)this.jump(dir||1);
   const feet=this.actor.y+56*s,p=this.platforms.find(p=>this.actor.x>=p.x-20*s&&this.actor.x<=p.x+p.width+20*s&&Math.abs(feet-p.top)<22*s);
   if(auto&&ground&&dir&&p){const edge=dir>0?p.x+p.width:p.x,dist=(edge-this.actor.x)*dir,next=this.platforms.find(n=>dir>0?n.x>=p.x+p.width:n.x+n.width<=p.x);if(dist<28*s&&next)this.jump(dir);}
   for(let i=1;i<checkpoints.length;i++)if(this.actor.x>=checkpoints[i]*s&&ground&&i>this.run.checkpoint){checkpointRun(this.app.save,i);this.app.saveNow();this.powerBurst('vegetables');this.hint(i===2?'نعدّي النهر على الخشب!':'نقطة آمنة جديدة يا بطل!');this.app.effect('chirp');}
   for(const star of this.starNodes){if(!star.image.visible)continue;const d=Math.hypot(this.actor.x-star.x,this.actor.y-star.image.y);if(d<(auto?84:48)*s&&collectStar(this.app.save,star.id)){star.image.visible=false;this.powerBurst('fruit');this.powerBurst('protein');sparkle(this,star.x,star.image.y,5);this.app.effect('tap');this.app.saveNow();const n=document.getElementById('adventure-stars');if(n)n.textContent=`${this.run.stars.length}/30`;}}
   if(this.actor.y>this.scale.height+100*s)this.returnToCheckpoint();
   if(this.actor.x<40*s){this.actor.x=40*s;body.setVelocityX(0);}
   if(this.actor.x>=10000*s)this.enterRescue();
   if(!this.rescuing&&time-this.lastInput>12000)this.hint('المس السهم، أو جناح العصفور للمساعدة.');
   if(dir&&this.powerGroups.includes('grains')&&(!this.lastEnergy||time-this.lastEnergy>4000)){this.lastEnergy=time;this.powerBurst('grains');}
   this.run.activeSeconds+=(Math.min(delta,80)/1000);if(time-this.lastSave>4000){this.lastSave=time;this.app.saveNow();}
  }
  const moving=Math.abs(body.velocity.x)>5,air=!body.blocked.down&&!body.touching.down;
  const resting=this.paused||!moving&&!air,frame=air?1:Math.floor(time/115)%4;this.hero.setTexture(resting?(time%3500<150?'ad-blink':'ad-idle'):`ad-run-${frame}`);const source=this.hero.texture.getSourceImage(),height=resting?this.heroHeight*.87:this.heroHeight;this.hero.setDisplaySize(height*source.width/source.height,height).setPosition(this.actor.x,this.actor.y+56*s).setFlipX(body.velocity.x<0);
  // The bird leaves the costume window for this adventure; one companion only.

  const groundP=this.platforms.find(p=>this.actor.x>=p.x&&this.actor.x<=p.x+p.width),shadowY=groundP?.top||this.groundY+14*s;this.shadow.setPosition(this.actor.x,shadowY+2*s).setAlpha(air?.14:.42);
  this.bird.update(time,this.actor.x-57*s,this.actor.y-65*s,.23*s,calm||this.paused);
  const scroll=this.cameras.main.scrollX;this.bg.tilePositionX=scroll*.14/(this.scale.height/1024);
  if(!this.paused){this.water.forEach((im,i)=>im.x=(3300+i*500)*s+(calm?0:Math.sin(time*.0008)*5*s));this.dino.setTexture(this.rescueFinishing||time%4200<260?'ad-dino-happy':'ad-dino-idle');this.dino.y=this.groundY+4*s+(calm?0:Math.sin(time*.003)*1.5*s);for(const n of this.starNodes)if(n.image.visible){n.image.y=n.y+(calm?0:Math.sin(time*.003+n.id)*4*s);}}
  const section=this.rescuing?'rescue':this.actor.x>6000*s?'clearing':this.actor.x>3300*s?'river':'jungle';this.app.emitState('adventure',section);const name=document.getElementById('adventure-section');if(name)name.textContent={jungle:'الغابة السحرية',river:'نهر الأصدقاء',clearing:'ندور على صاحبنا',rescue:'نساعد الديناصور'}[section];
  const shell=document.getElementById('shell');shell.dataset.adventurePosition=JSON.stringify({x:Math.round(this.actor.x/s),y:Math.round(this.actor.y),grounded:body.blocked.down,checkpoint:this.run.checkpoint,stars:this.run.stars.length,paused:this.paused,assisted:time<this.guideUntil});
 }
}
export class IslandReward extends Phaser.Scene{
 constructor(){super('Reward');}
 create(){this.app=this.game.registry.get('app');cover(this,'ad-jungle');this.add.rectangle(0,0,this.scale.width,this.scale.height,0x231647,.5).setOrigin(0);this.glow=this.add.image(this.scale.width/2,this.scale.height*.41,'magic-glow').setDisplaySize(this.scale.width*.95,this.scale.width*.95).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffda6a);this.egg=this.add.image(this.scale.width/2,this.scale.height*.40,'ad-egg-0').setDisplaySize(this.scale.width*.57,this.scale.width*.57);this.bird=new BirdCompanion(this);this.app.sceneReady('Reward');this.app.voice.play('islandEgg');sparkle(this,this.egg.x,this.egg.y,14);}
 update(time){const calm=this.app.save.settings.reducedMotion;this.egg.angle=calm?0:Math.sin(time*.0018)*2;this.bird.update(time,this.scale.width*.79,this.scale.height*.50,this.scale.width/390*.28,calm);}
}
export class RoomEgg{
 constructor(scene){this.scene=scene;this.sprite=scene.add.image(0,0,'ad-egg-0').setOrigin(.5,.5).setDepth(11);this.shadow=scene.add.image(0,0,'contact-shadow').setDepth(10).setAlpha(.3);this.layout();}
 layout(){const sc=this.scene,w=sc.scale.width,h=sc.scale.height;const z=roomZones(w,h);this.x=z.left;this.y=z.egg;this.sprite.setPosition(this.x,this.y).setDisplaySize(w*.23,w*.23);this.shadow.setPosition(this.x,this.y-2).setDisplaySize(w*.19,10);}
 update(time){const sc=this.scene,state=eggProgress(sc.app.save);this.sprite.visible=!!state;this.shadow.visible=!!state;const target=document.getElementById('room-egg');if(target){target.hidden=!state;if(state){target.dataset.stage=state.stage;sc.app.positionTarget('room-egg',{x:this.x-28,y:this.y-28,width:56,height:56});}}if(!state)return;this.sprite.setTexture(`ad-${state.key}`).setAngle(sc.app.save.settings.reducedMotion?0:Math.sin(time*.0018)*(state.stage===3?1:2));if(this.lastStage!==state.stage){this.lastStage=state.stage;sc.app.saveNow();}}
}
