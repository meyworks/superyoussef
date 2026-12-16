import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {armBind,mapUpperPoint,deformUpperPoint} from '../src/arm-skinning.js';
import {sampleMotion} from '../src/character-motion.js';
const model=JSON.parse(readFileSync(new URL('../src/continuous-arm-model.json',import.meta.url),'utf8'));
const rest={leftArm:0,rightArm:0,leftElbow:0,rightElbow:0,leftWrist:0,rightWrist:0};
const close=(a,b,e=.00001)=>assert(Math.hypot(a.x-b.x,a.y-b.y)<e);
test('neutral continuous skin exactly matches its original connected artwork',()=>{
 for(const side of ['left','right'])for(const key of ['shoulder','elbow','wrist','tip']){
  const a=model.arms[side][key],p={x:a[0],y:a[1]};close(deformUpperPoint(p,rest,model,armBind(p,model,side)),mapUpperPoint(p,model));
 }
});
test('shoulder anchors remain attached under waving and feeding extremes',()=>{
 for(const side of ['left','right'])for(const action of ['wave','feed','dance','jump']){
  const a=model.arms[side].shoulder,p={x:a[0],y:a[1]},pose=sampleMotion(action,950,950);close(deformUpperPoint(p,pose,model,armBind(p,model,side)),mapUpperPoint(p,model));
 }
});
test('elbow skin mapping stays continuous on both sides of the bend',()=>{
 for(const side of ['left','right']){
  const elbow=model.arms[side].elbow,pose=sampleMotion(side==='left'?'wave':'feed',950,950);
  for(let y=-60;y<=60;y+=5){const a={x:elbow[0]+10,y:elbow[1]+y},b={x:a.x+.01,y:a.y};const da=deformUpperPoint(a,pose,model,armBind(a,model,side)),db=deformUpperPoint(b,pose,model,armBind(b,model,side));assert(Math.hypot(da.x-db.x,da.y-db.y)<.05);}
 }
});
test('wrist motion turns the same hand around its joint without joint translation',()=>{
 for(const side of ['left','right']){
  const w=model.arms[side].wrist,p={x:w[0],y:w[1]},bind=armBind(p,model,side),a={...rest,leftArm:35,leftElbow:80,rightArm:35,rightElbow:80},b={...a,leftWrist:20,rightWrist:-20};close(deformUpperPoint(p,a,model,bind),deformUpperPoint(p,b,model,bind));
 }
});
test('hand-to-mouth validation pose reaches the face without introducing food gameplay',()=>{
 const tip=model.arms.right.tip,p={x:tip[0],y:tip[1]},pose=sampleMotion('feed',950,950),point=deformUpperPoint(p,pose,model,armBind(p,model,'right'));
 assert(Math.hypot(point.x-60,point.y+550)<100);assert.equal(pose.flight,0);
});
