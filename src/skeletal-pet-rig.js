import {BirdAnimator} from './bird-animation.js';
import Phaser from 'phaser';
import parts from './rig-parts.json';
import {sampleMotion,solveTwoBone,actionDurations} from './character-motion.js';
import {ContinuousUpperBody} from './continuous-upper-body.js';

const rad=Phaser.Math.DegToRad;
export class LayeredPetRig {
 constructor(scene){
  this.scene=scene;this.action='idle';this.actionStart=0;this.gaze={x:0,y:0};this.target={x:0,y:0};this.birdActionUntil=0;this.lightAmount=0;
  this.root=scene.add.container().setDepth(8);this.tintParts=[];
  this.legs={left:this.makeLeg('left'),right:this.makeLeg('right')};
  this.chestBone=scene.add.container(0,-576);this.root.add(this.chestBone);
  this.cape=scene.add.container(-585,-1046);this.root.addAt(this.cape,0);this.bands=[];
  const texture=scene.textures.get('v2-cape'),source=texture.getSourceImage();
  for(let i=0;i<16;i++){
   const y=Math.floor(i*source.height/16),height=Math.min(source.height-y,Math.ceil(source.height/16)+2),key=`refined-cape-${i}`;
   if(!texture.has(key))texture.add(key,0,0,y,source.width,height);
   const band=scene.add.image(0,i*880/16,'v2-cape',key).setOrigin(0).setDisplaySize(900,height/source.height*880);this.cape.add(band);this.bands.push(band);this.tintParts.push(band);
  }
  this.upperBody=new ContinuousUpperBody(scene,this.chestBone);this.body=this.upperBody.back;this.chestBone.add(this.body);this.tintParts.push(this.body,this.upperBody.front);
  this.arms={left:this.makeArm('left'),right:this.makeArm('right')};
  this.headPivot=scene.add.container(-34.5,-445);this.chestBone.add(this.headPivot);
  this.head=scene.add.image(0,0,'v2-head-idle').setOrigin(.5,1).setDisplaySize(545,515);
  this.eyes=scene.add.image(0,0,'rig-eyes-idle').setOrigin(.5,1);
  this.eyelids=scene.add.image(0,0,'rig-eyes-blink').setOrigin(.5,1).setAlpha(0);
  this.mouth=scene.add.image(0,0,'rig-mouth-idle').setOrigin(.5,1);
  this.mouthExpression=scene.add.image(0,0,'rig-mouth-laugh').setOrigin(.5,1).setAlpha(0);
  if(scene.game.renderer.type===Phaser.WEBGL){this.eyes.setPipeline('PetGaze');this.eyelids.setPipeline('PetLids');}
  this.headPivot.add([this.head,this.eyes,this.eyelids,this.mouth,this.mouthExpression]);this.tintParts.push(this.head,this.eyes,this.eyelids,this.mouth,this.mouthExpression);
  this.chestBone.add(this.upperBody.front);
  this.portal=scene.add.container(35,-129);this.chestBone.add(this.portal);
  this.chamber=scene.add.image(0,0,'magic-glow').setDisplaySize(338,338).setTint(0x9b80f4).setAlpha(.8);this.portal.add(this.chamber);
  // Root display-list containers are used for masks in Phaser 3. The world transform
  // follows the torso; the ring renders over the bird with a reliable circular clip.
  this.bird=scene.add.container().setDepth(8.2);
  this.leftWing=scene.add.image(-66,16,'v2-wing-left').setOrigin(.85,.65).setDisplaySize(112,118);
  this.rightWing=scene.add.image(66,16,'v2-wing-right').setOrigin(.15,.65).setDisplaySize(112,118);
  this.birdBody=scene.add.image(0,0,'rig-bird-body-idle').setDisplaySize(200,220);
  this.birdHeadPivot=scene.add.container(0,24);
  this.birdHead=scene.add.image(0,0,'rig-bird-head-idle').setOrigin(.5,.61).setDisplaySize(200,220);this.birdHeadPivot.add(this.birdHead);
  this.sleepingBird=scene.add.image(0,0,'v2-bird-sleep').setDisplaySize(182,124).setVisible(false);
  this.bird.add([this.leftWing,this.rightWing,this.birdBody,this.birdHeadPivot,this.sleepingBird]);
  this.birdAnimator=new BirdAnimator(scene,{root:this.bird,left:this.leftWing,right:this.rightWing,body:this.birdBody,head:this.birdHead,sleep:this.sleepingBird});
  this.ring=scene.add.image(0,0,'v2-portal').setDepth(8.4);
  this.maskGraphics=scene.make.graphics({add:false});this.birdMask=this.maskGraphics.createGeometryMask();this.bird.setMask(this.birdMask);
  this.sparks=[];for(let i=0;i<5;i++){const s=scene.add.image(0,0,'v2-star').setDisplaySize(12,12);this.portal.add(s);this.sparks.push(s);}
  this.nextBlink=scene.time.now+2700;this.nextBirdBlink=scene.time.now+3400;this.blinkUntil=0;this.birdBlinkUntil=0;this.pose=null;
 }
 imagePart(name){const m=parts.parts[name];const sprite=this.scene.add.image(0,0,`rig-${name}`).setOrigin(m.pivot[0]/m.size[0],m.pivot[1]/m.size[1]);this.tintParts.push(sprite);return sprite;}
 makeLeg(side){
  const upper=parts.parts[`${side}-thigh`],lower=parts.parts[`${side}-shin`];
  const hip=this.scene.add.container(upper.sourcePivot[0]-512,upper.sourcePivot[1]-1536),knee=this.scene.add.container(lower.sourcePivot[0]-upper.sourcePivot[0],lower.sourcePivot[1]-upper.sourcePivot[1]);
  hip.add(this.imagePart(`${side}-thigh`));knee.add(this.imagePart(`${side}-shin`));
  const ankle=this.scene.add.container(lower.sourceEnd[0]-lower.sourcePivot[0],lower.sourceEnd[1]-lower.sourcePivot[1]);ankle.add(this.imagePart(`${side}-foot`));knee.add(ankle);hip.add(knee);this.root.add(hip);
  const a={x:upper.sourcePivot[0]-512,y:upper.sourcePivot[1]-1536},b={x:lower.sourcePivot[0]-512,y:lower.sourcePivot[1]-1536},foot={x:lower.sourceEnd[0]-512,y:lower.sourceEnd[1]-1536};
  return{hip,knee,ankle,a,b,foot,upperLength:Math.hypot(b.x-a.x,b.y-a.y),lowerLength:Math.hypot(foot.x-b.x,foot.y-b.y),baseUpper:Math.atan2(b.y-a.y,b.x-a.x),baseLower:Math.atan2(foot.y-b.y,foot.x-b.x)};
 }
 makeArm(side){
  const a=this.upperBody.arm(side),shoulder=this.scene.add.container(a.shoulder.x,a.shoulder.y),elbow=this.scene.add.container(a.elbow.x-a.shoulder.x,a.elbow.y-a.shoulder.y),wrist=this.scene.add.container(a.wrist.x-a.elbow.x,a.wrist.y-a.elbow.y);
  shoulder.add(elbow);elbow.add(wrist);this.chestBone.add(shoulder);
  // Joint markers drive touch targets and inspection; no segmented skin sprites.
  const palm={alpha:0,getBounds:()=>this.upperBody.handBounds(side)},hand={alpha:1};return{shoulder,elbow,wrist,hand,palm};
 }
 layout(layout){this.layoutData=layout;this.root.setPosition(layout.x,layout.baseline).setScale(layout.scale).setAngle(0);}
 lookAt(x,y){const l=this.layoutData;if(!l)return;this.target.x=Phaser.Math.Clamp((x-l.x)/(l.w*.35),-1,1);this.target.y=Phaser.Math.Clamp((y-(l.top+l.height*.19))/(l.h*.35),-1,1);}
 react(type='wave'){
  if(this.action!=='idle'&&this.scene.time.now-this.actionStart<250)return false;
  this.action=type;this.actionStart=this.scene.time.now;
  this.scene.app.effect(type==='rest'?'rest':type==='laugh'?'laugh':'boing');this.scene.app.voice.play(type==='rest'?'sleep':'celebrate');return true;
 }
 birdReact(){this.birdActionUntil=this.scene.time.now+1600;const state=this.scene.app.birdState();this.scene.app.effect(state.state==='low-energy'?'rest':'chirp');this.scene.app.birdVoice(state.state==='low-energy'?'birdLow':'birdHello');}
 setBirdTexture(key){const sleep=key==='sleep';this.sleepingBird.visible=sleep;this.birdBody.visible=!sleep;this.birdHeadPivot.visible=!sleep;if(!sleep)this.birdHead.setTexture(`rig-bird-head-${key==='blink'?'blink':'idle'}`).setDisplaySize(200,220);}
 attachBird(){this.birdOut=false;this.resting=false;this.bird.setDepth(8.2).setMask(this.birdMask);this.setBirdTexture('idle');}
 setLighting(value){this.scene.tweens.add({targets:this,lightAmount:value,duration:this.scene.app.save.settings.reducedMotion?0:500});}
 update(time,delta){
  const l=this.layoutData;if(!l||this.destroyed||!this.head.scene||!this.eyelids.scene)return;
  const calm=this.scene.app.save.settings.reducedMotion,t=time/1000,dt=Math.min(50,delta||16.7),blend=1-Math.exp(-dt/75);
  const review=this.reviewOverride;if(review)this.action=review.action;
  const duration=actionDurations[this.action]||1500;
  if(!review&&this.action!=='idle'&&time-this.actionStart>=duration){this.action='idle';this.scene.app.emitState('hero','idle');}
  const elapsed=review?duration*review.progress:this.action==='idle'?0:time-this.actionStart,target=sampleMotion(this.action,elapsed,review?500:time,calm);
  if(!this.pose||review)this.pose={...target};else for(const key of Object.keys(target))this.pose[key]+= (target[key]-this.pose[key])*blend;
  const p=this.pose;
  this.root.setPosition(l.x,l.baseline-p.flight*l.scale).setScale(l.scale).setAngle(0);
  this.chestBone.setPosition(p.pelvisX,-576+p.pelvisY).setAngle(p.torso);
  this.cape.setPosition(-585+p.pelvisX,-1046+p.pelvisY).setAngle(p.torso);
  this.gaze.x+=(this.target.x-this.gaze.x)*blend;this.gaze.y+=(this.target.y-this.gaze.y)*blend;
  this.headPivot.setAngle((calm?0:this.gaze.x*1.2)+p.head);
  if(this.eyes.pipeline?.name==='PetGaze')this.eyes.pipeline.set2f('uGaze',calm?0:this.gaze.x,calm?0:this.gaze.y);
  for(const[side,leg]of Object.entries(this.legs)){
   const hip={x:leg.a.x+p.pelvisX,y:leg.a.y+p.pelvisY},foot={x:leg.foot.x,y:leg.foot.y-(side==='left'?p.leftLift:p.rightLift)};
   const ik=solveTwoBone(hip,foot,leg.upperLength,leg.lowerLength,side==='left'?1:-1);
   leg.hip.setPosition(hip.x,hip.y).setRotation(ik.upper-leg.baseUpper);leg.knee.rotation=ik.lower-leg.baseLower-leg.hip.rotation;
   leg.ankle.rotation=-leg.hip.rotation-leg.knee.rotation;
  }
  for(const[side,arm]of Object.entries(this.arms)){
   const left=side==='left',upper=left?p.leftArm:p.rightArm,lower=left?p.leftElbow:p.rightElbow;
   arm.shoulder.setAngle(upper);arm.elbow.setAngle(lower);arm.wrist.setAngle(left?p.leftWrist:p.rightWrist);
   arm.palm.alpha=left?p.palm:0;arm.hand.alpha=1-arm.palm.alpha;
  }
  this.upperBody.update(p);
  for(let i=0;i<this.bands.length;i++)this.bands[i].x=calm?0:Math.sin(t*2.2-i*.24)*i*.55;
  if(time>this.nextBlink&&this.action==='idle'){this.blinkUntil=time+200;this.nextBlink=time+3000+Math.random()*2300;}
  let eyeAlpha=0,mouthAlpha=0,mouthKey='idle',eyeKey='blink';
  if(time<this.blinkUntil)eyeAlpha=Math.sin((1-(this.blinkUntil-time)/200)*Math.PI);
  if(this.action==='laugh'){eyeKey='laugh';eyeAlpha=Math.min(1,p.mouth*1.8);mouthKey='laugh';mouthAlpha=Math.min(1,p.mouth*1.7);}
  else if(this.action==='rest'){eyeAlpha=Math.min(1,Math.sin(Math.min(1,elapsed/duration)*Math.PI)*1.6);mouthKey='smile';mouthAlpha=eyeAlpha;}
  else if(this.action!=='idle'){mouthKey='cheer';mouthAlpha=Math.min(.9,p.mouth+.35);}
  const preferred=this.scene.app.save.equippedItems.includes('pose-cheer');this.headBaseKey=preferred?'v2-head-cheer':'v2-head-idle';
  if(preferred&&this.action==='idle'){mouthKey='cheer';mouthAlpha=.95;}
  this.eyelids.setTexture(`rig-eyes-${eyeKey}`).setAlpha(eyeAlpha>0?1:0);
  if(this.eyelids.pipeline?.name==='PetLids')this.eyelids.pipeline.set1f('uClose',eyeAlpha);else this.eyelids.alpha=eyeAlpha;
  this.mouthExpression.setTexture(`rig-mouth-${mouthKey}`).setAlpha(mouthAlpha);
  this.mouthExpression.y=this.action==='laugh'&&!calm?Math.sin(t*17)*1.2:0;
  const reacting=time<this.birdActionUntil;
  this.birdHeadPivot.visible=true;this.birdHeadPivot.angle=0;const birdPose=this.birdAnimator.update(time,this.scene.app.birdState(),{touch:reacting,resting:this.resting&&!this.scene.birdTransfer,flying:!!this.scene.birdTransfer});
  const m=this.portal.getWorldTransformMatrix(),scale=Math.hypot(m.a,m.b);
  this.ring.setPosition(m.tx,m.ty).setDisplaySize(360*scale,360*scale).setRotation(Math.atan2(m.b,m.a));
  if(!this.birdOut)this.bird.setPosition(m.tx+birdPose.x*scale,m.ty+scale*(4+birdPose.y)).setScale(scale).setAngle(0);
  this.maskGraphics.clear().fillStyle(0xffffff).fillCircle(m.tx,m.ty,129*scale);
  this.sparks.forEach((s,i)=>{const a=i*Math.PI*.4+(calm?0:t*.2);s.setPosition(Math.cos(a)*151,Math.sin(a)*151);s.alpha=calm?.6:.55+Math.sin(t*2+i)*.15;});
  this.scene.app.positionTarget('bird-tap',{x:m.tx-180*scale,y:m.ty-180*scale,width:360*scale,height:360*scale});
  this.scene.app.positionTarget('arm-left-tap',this.upperBody.handBounds('left'));this.scene.app.positionTarget('arm-right-tap',this.upperBody.handBounds('right'));
  this.feet={};for(const[side,leg]of Object.entries(this.legs)){const matrix=leg.ankle.getWorldTransformMatrix(),meta=parts.parts[`${side}-foot`];this.feet[side]=matrix.transformPoint(0,meta.sourceEnd[1]-meta.sourcePivot[1]);}
  const light=this.lightAmount,tint=Phaser.Display.Color.GetColor(Math.round(255-light*43),Math.round(250-light*38),Math.round(239+light*4));
  if(tint!==this.lastTint){this.tintParts.forEach(part=>{if(part.setTint)part.setTint(tint);});this.lastTint=tint;}
  const palmBounds=this.arms.left.palm.getBounds();
  this.scene.app.poseGeometry({x:m.tx,y:m.ty,r:180*scale,heroY:this.root.y,action:this.action,gaze:{...this.gaze},head:this.headBaseKey,armRenderer:this.upperBody.mode,armMeshCount:this.upperBody.meshes.length,rootScale:this.root.scaleX,rootRotation:this.root.angle,joints:{leftShoulder:this.arms.left.shoulder.angle,leftElbow:this.arms.left.elbow.angle,rightShoulder:this.arms.right.shoulder.angle,leftHip:this.legs.left.hip.angle,leftKnee:this.legs.left.knee.angle,torso:this.chestBone.angle},palm:{x:palmBounds.x,y:palmBounds.y,width:palmBounds.width,height:palmBounds.height,alpha:this.arms.left.palm.alpha},feet:this.feet,flight:p.flight});
 }
 destroy(){this.destroyed=true;this.bird.destroy();this.ring.destroy();this.maskGraphics.destroy();}
}
