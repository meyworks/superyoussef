import test from 'node:test';
import assert from 'node:assert/strict';
import {solveTwoBone,sampleMotion} from '../src/character-motion.js';
import {petLayout} from '../src/pet-layout.js';

test('two-bone IK preserves bone lengths and reaches planted ankle targets',()=>{
 const ankle={x:35,y:425},a=305,b=135;
 for(const hip of [{x:0,y:0},{x:8,y:18},{x:-9,y:32}]){
  const solved=solveTwoBone(hip,ankle,a,b,-1);
  const end={x:solved.knee.x+Math.cos(solved.lower)*b,y:solved.knee.y+Math.sin(solved.lower)*b};
  assert(Math.abs(Math.hypot(solved.knee.x-hip.x,solved.knee.y-hip.y)-a)<.001);
  assert(Math.hypot(end.x-ankle.x,end.y-ankle.y)<.001);
 }
});
test('IK safely clamps impossible and zero-distance targets without NaN',()=>{
 for(const ankle of [{x:0,y:0},{x:0,y:9000}]){
  const pose=solveTwoBone({x:0,y:0},ankle,300,130,1);
  assert(Number.isFinite(pose.upper)&&Number.isFinite(pose.lower));
 }
});
test('waving articulates shoulder, elbow and wrist while leaving the root grounded',()=>{
 const pose=sampleMotion('wave',950,950);
 assert(pose.leftArm>60);assert(pose.leftElbow>90);assert.equal(pose.palm,1);assert.equal(pose.flight,0);
 assert(Math.abs(pose.rightArm)<12);
});
test('dance alternates steps; jump has anticipation, flight and landing',()=>{
 const dance=sampleMotion('dance',450,450);assert(dance.leftLift>0||dance.rightLift>0);assert(Math.abs(dance.torso)>0);
 assert(sampleMotion('jump',200,200).pelvisY>0);assert(sampleMotion('jump',700,700).flight>20);assert(sampleMotion('jump',1300,1300).pelvisY>0);
});
test('reduced-motion mode suppresses flight and joint swaying',()=>{
 for(const action of ['wave','dance','jump','laugh']){
  const pose=sampleMotion(action,600,600,true);assert.equal(pose.flight,0);assert.equal(pose.torso,0);assert.equal(pose.pelvisX,0);assert.equal(pose.leftLift,0);
 }
});
test('responsive hero and portal clear the reserved header and navigation bands',()=>{
 for(const[w,h]of[[320,568],[360,640],[360,800],[390,844],[412,915],[430,932]]){
  const layout=petLayout(w,h);assert(layout.top>=160);assert.equal(layout.baseline,h-104);assert(layout.tummy.r*2>=56);
 }
});
