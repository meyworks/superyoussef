import {BirdAnimator,foodMagic} from './bird-animation.js';
import Phaser from 'phaser';
import manifest from './frame-character-manifest.json';
import {frameAt,frameCharacterLayout} from './frame-character-timeline.js';

// Approval candidate: one complete pre-rendered body texture per animation frame.
// The existing rig is deliberately neither extended nor modified here.
export class FramePetRenderer {
 constructor(scene){
  this.scene=scene;this.action='idle';this.actionStart=0;this.gaze={x:0,y:0};this.lightAmount=0;
  this.root=scene.add.container().setDepth(8);
  this.hero=scene.add.image(0,0,`whole-body-${manifest.keyframes.standing}`).setOrigin(.5,1510/1536);this.root.add(this.hero);
  this.portal=scene.add.container();this.root.add(this.portal);
  this.bird=scene.add.container().setDepth(8.2);
  this.leftWing=scene.add.image(-60,12,'v2-wing-left').setOrigin(.85,.65).setDisplaySize(98,108);
  this.rightWing=scene.add.image(60,12,'v2-wing-right').setOrigin(.15,.65).setDisplaySize(98,108);
  this.birdBody=scene.add.image(0,0,'rig-bird-body-idle').setDisplaySize(180,198);
  this.birdHead=scene.add.image(0,20,'rig-bird-head-idle').setOrigin(.5,.61).setDisplaySize(180,198);
  this.sleepingBird=scene.add.image(0,0,'v2-bird-sleep').setDisplaySize(182,124).setVisible(false);
  this.bird.add([this.leftWing,this.rightWing,this.birdBody,this.birdHead,this.sleepingBird]);
  this.birdAnimator=new BirdAnimator(scene,{root:this.bird,left:this.leftWing,right:this.rightWing,body:this.birdBody,head:this.birdHead,sleep:this.sleepingBird});
  this.maskGraphics=scene.make.graphics({add:false});this.birdMask=this.maskGraphics.createGeometryMask();this.bird.setMask(this.birdMask);
  this.nextBlink=scene.time.now+3000;this.blinkUntil=0;
 }
 layout(layout){
  this.layoutData=layout;this.composition=layout.characterComposition||frameCharacterLayout(layout.w,layout.h);
  const l=this.composition;this.root.setPosition(l.x,l.baseline).setScale(l.scale).setAngle(0);
  this.hero.setDisplaySize(1024,1536);
  this.portal.setPosition(manifest.portal.center[0]-512,manifest.portal.center[1]-1510);
 }
 lookAt(x,y){const l=this.layoutData;this.gaze={x:Phaser.Math.Clamp((x-l.w/2)/(l.w*.35),-1,1),y:Phaser.Math.Clamp((y-l.h*.3)/(l.h*.35),-1,1)};}
 react(type='wave'){
  // Only the wave is within this visual approval gate. Existing full actions
  // remain available at the unchanged default/fallback URL.
  if(this.scene.time.now-this.actionStart<250&&this.action!=='idle')return false;
  this.action='wave';this.actionStart=this.scene.time.now;this.scene.app.effect('boing');return true;
 }
 birdReact(reaction){this.birdActionUntil=this.scene.time.now+1600;if(reaction){this.birdPreview={daily:reaction.nextDaily,until:this.scene.time.now+1800};const p=this.portal.getWorldTransformMatrix();foodMagic(this.scene,reaction,p.tx,p.ty);}else{const state=this.scene.app.birdState();this.scene.app.effect(state.state==='low-energy'?'rest':'chirp');this.scene.app.birdVoice(state.state==='low-energy'?'birdLow':state.state==='super'?'birdSuper':'birdHello');}}
 setBirdTexture(key){const sleep=key==='sleep';this.sleepingBird.visible=sleep;for(const part of [this.birdBody,this.birdHead,this.leftWing,this.rightWing])part.visible=!sleep;if(!sleep)this.birdHead.setTexture(`rig-bird-head-${key==='blink'?'blink':'idle'}`);}
 attachBird(){this.birdOut=false;this.resting=false;this.bird.setDepth(8.2).setMask(this.birdMask);this.setBirdTexture('idle');}
 setLighting(value){this.scene.tweens.add({targets:this,lightAmount:value,duration:this.scene.app.save.settings.reducedMotion?0:500});}
 update(time){
  if(!this.composition||this.destroyed)return;
  const calm=this.scene.app.save.settings.reducedMotion,l=this.composition,review=this.reviewOverride;
  let elapsed=time-this.actionStart;
  const duration=manifest.wave.frames.length/manifest.wave.fps*1000;
  if(review){this.action=review.action;elapsed=review.progress*duration;}
  else if(this.action==='wave'&&elapsed>=duration){this.action='idle';this.scene.app.emitState('hero','idle');}
  const index=this.action==='wave'?frameAt(manifest.wave.frames,manifest.wave.fps,elapsed,calm):manifest.keyframes.standing;
  this.frameIndex=index;this.hero.setTexture(`whole-body-${index}`).setDisplaySize(1024,1536);
  const m=this.portal.getWorldTransformMatrix(),reacting=time<this.birdActionUntil;
  const daily=this.birdPreview&&time<this.birdPreview.until?this.birdPreview.daily:this.scene.app.birdState();
  const pose=this.birdAnimator.update(time,daily,{touch:reacting,resting:this.resting&&!this.scene.birdTransfer,flying:!!this.scene.birdTransfer});
  if(!this.birdOut)this.bird.setPosition(m.tx+pose.x*l.scale,m.ty+6*l.scale+pose.y*l.scale).setScale(l.scale*.85).setAngle(0);
  this.maskGraphics.clear().fillStyle(0xffffff).fillEllipse(m.tx,m.ty,manifest.portal.radius[0]*2*l.scale,manifest.portal.radius[1]*2*l.scale);
  const world=(x,y)=>({x:l.left+x*l.scale,y:l.top+y*l.scale});
  const rect=(x,y,w,h)=>({...world(x,y),width:w*l.scale,height:h*l.scale});
  this.scene.app.positionTarget('face-tap',rect(330,85,330,355));
  this.scene.app.positionTarget('hero-tap',rect(310,1010,390,420));
  const hand=this.action==='wave'?[140,380,225,400]:[190,825,155,205];
  this.scene.app.positionTarget('arm-left-tap',rect(...hand));
  this.scene.app.positionTarget('arm-right-tap',rect(710,820,155,205));
  this.scene.app.positionTarget('bird-tap',rect(445,650,210,190));
  this.feet={left:world(330,1510),right:world(650,1510)};
  const tint=Phaser.Display.Color.GetColor(255-this.lightAmount*43,250-this.lightAmount*38,239+this.lightAmount*4);
  this.hero.setTint(tint);for(const child of [this.birdBody,this.birdHead,this.leftWing,this.rightWing,this.sleepingBird])child.setTint(tint);
  this.scene.app.poseGeometry({x:m.tx,y:m.ty,r:104*l.scale,heroY:l.baseline,action:this.action,frame:index,frameRenderer:'whole-body-frames',rootScale:l.scale,rootRotation:0,gaze:this.gaze,feet:this.feet,flight:0,pending:manifest.pending});
 }
 destroy(){this.destroyed=true;this.bird.destroy();this.maskGraphics.destroy();}
}
