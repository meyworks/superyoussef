import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sweptContact} from '../src/pet-surface.js';
import {petPerformance} from '../src/pet-performance.js';
test('long coalesced strokes cross a visible surface even when both endpoints miss it',()=>{
 const result=sweptContact({x:0,y:0},{x:200,y:0},p=>p.x>=60&&p.x<=140);
 assert(Math.abs(result.distance-80)<7);
});
test('equal rubbing distance at sparse and dense event rates has comparable contact',()=>{
 const integrate=count=>{let total=0;for(let i=0;i<count;i++)total+=sweptContact({x:200*i/count,y:0},{x:200*(i+1)/count,y:0},p=>p.x>=60&&p.x<=140).distance;return total;};
 assert(Math.abs(integrate(2)-integrate(100))<7);
});
test('corrective room poses preserve the torso and stay inside the native attachment envelope',()=>{
 for(const type of ['poke','tumble','tail','belly','stroke','wash','dry','milk','phone','pie','stretch'])for(let t=0;t<=2000;t+=40){const p=petPerformance(type,t);assert.equal(p.torsoX,0);assert.equal(p.torsoY,0);assert(Math.abs(p.head)<=3);assert(Math.abs(p.left)<=5);assert(Math.abs(p.right)<=5);}
});
