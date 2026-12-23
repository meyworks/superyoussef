import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EYES,gazeOffsets,GazeFocus} from '../src/bird-gaze.js';
test('screen targets never dislocate native pupils beyond their individual safe ranges',()=>{
 for(const x of [-5000,0,222,274,302,400,5000])for(const y of [-5000,0,154,194,440,5000]){
  gazeOffsets({x,y}).forEach((p,i)=>{const e=EYES[i];assert(p.x>=-e.left&&p.x<=e.right);assert(Math.abs(p.y)<=e.vertical);});
 }
 assert.deepEqual(gazeOffsets(null),[{x:0,y:0},{x:0,y:0}]);
});
test('near-beak tracking converges the two original irises rather than shifting both together',()=>{
 const [left,right]=gazeOffsets({x:274,y:194});assert(left.x>3);assert(right.x< -3);assert(left.y>0&&right.y>0);
 const a=gazeOffsets({x:-500,y:100}),b=gazeOffsets({x:1000,y:100});assert(a.every(p=>p.x<0));assert(b.every(p=>p.x>0));
});
test('touch release holds gaze for one second; secondary touches and cancellation cannot steal ownership',()=>{
 const g=new GazeFocus(),p={x:40,y:60};g.observe('down',1,p,100);g.observe('move',2,{x:999,y:999},200,{primary:false});assert.deepEqual(g.target(300),p);g.observe('up',1,p,400);assert.deepEqual(g.target(1399),p);assert.equal(g.target(1400),null);g.observe('move',3,p,2000,{mouse:true});assert.deepEqual(g.target(2500),p);g.reset();assert.equal(g.target(2500),null);
});
