import {test} from 'node:test';import assert from 'node:assert/strict';
import {birdPose} from '../src/bird-motion.js';
import {BirdAnimator} from '../src/bird-animation.js';
const daily=(state,recoveryProgress=1)=>({state,recoveryProgress,hydrated:false});
test('a paused adventure freezes the shared companion even when reduced motion is off',()=>{
 const previous=globalThis.document;globalThis.document={getElementById:()=>null};
 const image=()=>({displayWidth:180,displayHeight:198,y:20,setDisplaySize(w,h){this.displayWidth=w;this.displayHeight=h;return this;},setAlpha(a){this.alpha=a;return this;},setVisible(v){this.visible=v;return this;},setTint(){return this;},setTexture(){return this;},setPosition(x,y){this.x=x;this.y=y;return this;}});
 try{const scene={add:{image},time:{now:0},app:{save:{settings:{reducedMotion:false}},emitState(){}}},parts={root:{addAt(){},add(){}},left:image(),right:image(),body:image(),head:image(),sleep:image()},animator=new BirdAnimator(scene,parts);animator.update(100,daily('happy'),{flying:true,calm:true});const wing=parts.left.angle,body=parts.body.displayHeight;animator.update(1500,daily('happy'),{flying:true,calm:true});assert.equal(parts.left.angle,wing);assert.equal(parts.body.displayHeight,body);assert.equal(wing,-9);}finally{globalThis.document=previous;}
});
test('existing dance, curious, laughing and food-peck expressions remain separate from the daily mood',()=>{const state=daily('happy'),base=birdPose(state,850);assert.notEqual(birdPose(state,850,{reaction:'dance'}).x,base.x);assert.notEqual(birdPose(state,850,{reaction:'curious'}).headAngle,base.headAngle);assert.notEqual(birdPose(state,850,{peck:true}).headAngle,base.headAngle);assert.equal(state.state,'happy');const low=birdPose(daily('low-energy'),2300,{reaction:'dance',touch:true});assert.equal(low.sleep,1);assert(low.wing<-45);});
test('five moods have distinct posture, resting, wing, glow and hover behavior',()=>{
 const neutral=birdPose(daily('neutral'),2300),low=birdPose(daily('low-energy'),2300),recover=birdPose(daily('recovering',.55),2300),happy=birdPose(daily('happy'),2300),superBird=birdPose(daily('super'),2300);
 assert.equal(low.sleep,1);assert(low.wing<-45);assert(low.glow<neutral.glow);assert(recover.wing>low.wing);assert(recover.glow>low.glow);assert(happy.glow>neutral.glow);assert.equal(superBird.stars,true);assert(superBird.glow>happy.glow);assert(superBird.y<0);
});
test('touch reactions cannot turn low energy into happy; companion can still guide and fly',()=>{
 const low=birdPose(daily('low-energy'),2300,{touch:true});assert.equal(low.sleep,1);assert(low.wing<-45);
 const flight=birdPose(daily('low-energy'),2300,{flying:true});assert.equal(flight.sleep,0);assert.equal(flight.flight,true);
});
test('reduced motion keeps recognizable static poses without flapping, hovering or breathing oscillation',()=>{
 for(const state of ['neutral','low-energy','recovering','happy','super']){
  const a=birdPose(daily(state,.4),1000,{calm:true}),b=birdPose(daily(state,.4),5000,{calm:true});for(const key of ['wing','headAngle','headY','x','y','glow','bodyScale'])assert.equal(a[key],b[key],state+' '+key);
 }
 assert.equal(birdPose(daily('low-energy'),0,{calm:true}).sleep,1);
});
