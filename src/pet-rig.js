import Phaser from 'phaser';

export class PetRig {
 constructor(scene){
  this.scene=scene;this.action='idle';this.actionStart=0;this.gaze={x:0,y:0};this.target={x:0,y:0};this.birdActionUntil=0;
  this.root=scene.add.container(0,0).setDepth(8);
  this.cape=scene.add.container(-640,-1045);this.root.add(this.cape);
  const texture=scene.textures.get('v2-cape'), source=texture.getSourceImage();
  this.bands=[];
  for(let i=0;i<16;i++){
   const y=Math.floor(i*source.height/16),height=Math.min(source.height-y,Math.ceil(source.height/16)+2);
   const key=`cape-band-${i}`;
   if(!texture.has(key))texture.add(key,0,0,y,source.width,height);
   const part=scene.add.image(0,i*980/16,'v2-cape',key).setOrigin(0).setDisplaySize(1000,height/source.height*980);
   this.cape.add(part);this.bands.push(part);
  }
  this.breath=scene.add.container(0,0);this.root.add(this.breath);
  this.body=scene.add.image(-512,-1536,'v2-hero-body').setOrigin(0);this.breath.add(this.body);
  this.headPivot=scene.add.container(-34.5,-1021);this.breath.add(this.headPivot);
  this.headBaseKey=scene.app.save.equippedItems.includes('pose-cheer')?'v2-head-cheer':'v2-head-idle';
  this.head=scene.add.image(0,0,this.headBaseKey).setOrigin(.5,1).setDisplaySize(545,515);
  this.expression=scene.add.image(0,0,'v2-head-laugh').setOrigin(.5,1).setAlpha(0);
  if(scene.game.renderer.type===Phaser.WEBGL)this.head.setPipeline('PetGaze');
  this.headPivot.add([this.head,this.expression]);
  this.portal=scene.add.container(55,-722);this.breath.add(this.portal);
  this.chamber=scene.add.image(0,0,'magic-glow').setDisplaySize(260,260).setTint(0xc17dff).setAlpha(.7);
  this.ring=scene.add.image(0,0,'v2-portal').setDisplaySize(280,280);
  this.portal.add(this.chamber);
  this.bird=scene.add.container(0,10);
  this.leftWing=scene.add.image(-56,15,'v2-wing-left').setOrigin(.85,.65).setDisplaySize(83,88).setAngle(-18);
  this.rightWing=scene.add.image(56,15,'v2-wing-right').setOrigin(.15,.65).setDisplaySize(83,88).setAngle(18);
  this.birdBody=scene.add.image(0,8,'v2-bird-idle').setDisplaySize(156,172);
  this.bird.add([this.leftWing,this.rightWing,this.birdBody]);
  this.portal.add([this.bird,this.ring]);
  this.maskGraphics=scene.make.graphics({add:false});this.bird.setMask(this.maskGraphics.createGeometryMask());
  this.sparks=[];
  for(let i=0;i<5;i++){const star=scene.add.image(0,0,'v2-star').setDisplaySize(13,13);this.portal.add(star);this.sparks.push(star);}
  this.nextBlink=2100;this.nextBirdBlink=3300;
 }
 layout(layout){this.layoutData=layout;this.root.setPosition(layout.x,layout.baseline).setScale(layout.scale);}
 lookAt(x,y){const l=this.layoutData;if(!l)return;this.target.x=Phaser.Math.Clamp((x-l.x)/(l.w*.35),-1,1);this.target.y=Phaser.Math.Clamp((y-(l.top+l.height*.19))/(l.h*.35),-1,1);}
 expressionTo(key,hold=900){
  const scene=this.scene;scene.tweens.killTweensOf(this.expression);
  this.expression.setTexture(`v2-head-${key}`).setDisplaySize(545,515);
  scene.tweens.add({targets:this.expression,alpha:1,duration:key==='blink'?65:130,ease:'Sine.inOut',onComplete:()=>{
   scene.time.delayedCall(hold,()=>scene.tweens.add({targets:this.expression,alpha:0,duration:key==='blink'?95:210,ease:'Sine.inOut'}));
  }});
 }
 react(type='jump'){
  if(this.action!=='idle')return false;
  this.action=type;this.actionStart=this.scene.time.now;
  this.expressionTo(type==='rest'?'blink':type==='laugh'?'laugh':'cheer',type==='rest'?1500:900);
  this.scene.app.effect(type==='rest'?'rest':type==='laugh'?'laugh':'boing');
  this.scene.app.voice.play(type==='rest'?'sleep':'celebrate');
  return true;
 }
 birdReact(){this.birdActionUntil=this.scene.time.now+1400;this.scene.app.effect('chirp');}
 setBirdTexture(key){this.birdBody.setTexture(`v2-bird-${key}`).setDisplaySize(key==='sleep'?182:156,key==='sleep'?124:172);}
 update(time,delta){
  if(!this.layoutData)return;
  const calm=this.scene.app.save.settings.reducedMotion;
  const t=time/1000, l=this.layoutData;
  const preferred=this.scene.app.save.equippedItems.includes('pose-cheer')?'v2-head-cheer':'v2-head-idle';
  if(preferred!==this.headBaseKey){this.headBaseKey=preferred;this.head.setTexture(preferred).setDisplaySize(545,515);}
  this.gaze.x=Phaser.Math.Linear(this.gaze.x,this.target.x,.075);this.gaze.y=Phaser.Math.Linear(this.gaze.y,this.target.y,.075);
  if(this.head.pipeline?.name==='PetGaze')this.head.pipeline.set2f('uGaze',calm?0:this.gaze.x,calm?0:this.gaze.y);
  const breathe=calm?0:Math.sin(t*2.1);
  this.breath.setScale(1+breathe*.003,1+breathe*.0045);
  this.headPivot.setAngle(calm?0:this.gaze.x*1.1+Math.sin(t*.8)*.3);
  for(let i=0;i<this.bands.length;i++){
   const amount=calm?0:Math.sin(t*2.4-i*.25)*i*.85;
   this.bands[i].x=amount;this.bands[i].scaleX=(1000/this.scene.textures.get('v2-cape').getSourceImage().width)*(1+(calm?0:Math.sin(t*2.4-i*.2)*.0015*i));
  }
  let jump=0,sx=1,sy=1,angle=0;
  if(this.action!=='idle'){
   const p=(time-this.actionStart)/1450;
   if(p>=1){this.action='idle';this.scene.app.emitState('hero','idle');}
   else if(!calm){
    if(this.action==='jump'||this.action==='celebrate'){
     if(p<.15){sx=1+Math.sin(p/.15*Math.PI)*.035;sy=1-Math.sin(p/.15*Math.PI)*.045;}
     else if(p<.74){jump=-Math.sin((p-.15)/.59*Math.PI)*l.height*.035;angle=Math.sin((p-.15)/.59*Math.PI)*-1.5;}
     else{const settle=Math.sin((p-.74)/.26*Math.PI);sx=1+settle*.025;sy=1-settle*.02;}
    }else if(this.action==='laugh'){angle=Math.sin(p*30)*.65;sy=1+Math.sin(p*30)*.006;this.headPivot.angle+=Math.sin(p*30)*1.3;}
    else if(this.action==='rest'){sy=1-.016*Math.sin(p*Math.PI);angle=1.5*Math.sin(p*Math.PI);}
   }
  }
  this.root.setPosition(l.x,l.baseline+jump).setScale(l.scale*sx,l.scale*sy).setAngle(angle);
  const reacting=time<this.birdActionUntil;
  this.leftWing.visible=!this.resting;this.rightWing.visible=!this.resting;
  if(!this.birdOut)this.bird.y=10+(calm?0:Math.sin(t*(reacting?12:3))* (reacting?6:2));
  this.leftWing.angle=-12+(calm?0:Math.sin(t*(reacting?17:3.2))*(reacting?31:6));
  this.rightWing.angle=12-(calm?0:Math.sin(t*(reacting?17:3.2))*(reacting?31:6));
  if(!this.birdOut)this.bird.setScale(1+(calm?0:Math.sin(t*3)*.014));
  if(time>this.nextBlink && this.action==='idle'){
   this.expressionTo('blink',75);this.nextBlink=time+3400+Math.random()*2100;
  }
  if(time>this.nextBirdBlink){this.setBirdTexture(this.resting?'sleep':'blink');this.scene.time.delayedCall(145,()=>{if(!this.resting)this.setBirdTexture('idle');});this.nextBirdBlink=time+3200+Math.random()*2000;}
  this.sparks.forEach((star,i)=>{const a=i*Math.PI*.4+(calm?0:t*.25);star.setPosition(Math.cos(a)*111,Math.sin(a)*111);star.alpha=calm?.7:.48+.25*Math.sin(t*2+i);});
  const m=this.portal.getWorldTransformMatrix();this.maskGraphics.clear().fillStyle(0xffffff).fillCircle(m.tx,m.ty,100*l.scale*sx);
  this.scene.app.positionTarget('bird-tap',{x:m.tx-140*l.scale,y:m.ty-140*l.scale,width:280*l.scale,height:280*l.scale});
  this.scene.app.poseGeometry({x:m.tx,y:m.ty,r:140*l.scale,heroY:this.root.y,action:this.action,gaze:{...this.gaze},head:this.headBaseKey});
 }
 destroy(){this.maskGraphics.destroy();}
}
