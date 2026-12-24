import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SceneTransitions} from '../src/scene-transitions.js';
import {BirdGaze} from '../src/bird-gaze.js';
const tick=()=>new Promise(r=>setImmediate(r));
function fixture(timeout=200){let current='HeroRoom';const f={locks:[],starts:[],rollbacks:[],ready:{}};f.gate=new SceneTransitions({current:()=>current,lock:x=>f.locks.push(x),open(to,from,ready){f.starts.push(to);f.ready[to]=ready;return()=>{};},commit:to=>current=to,rollback:(to,from,error)=>f.rollbacks.push(error.message),emergency:e=>f.rollbacks.push(e.message)},{timeout});return f;}
test('only matching completed creation commits; repeated navigation coalesces without stale readiness',async()=>{
 const f=fixture(),p=f.gate.go('FoodStation');await tick();f.ready.FoodStation('TummyWorld');assert(f.gate.busy);for(let i=0;i<100;i++)f.gate.go(i===99?'HeroRoom':'TummyWorld');f.ready.FoodStation('FoodStation');await tick();assert.deepEqual(f.starts,['FoodStation','HeroRoom']);f.ready.HeroRoom('HeroRoom');assert(await p);assert(!f.gate.busy);assert.deepEqual(f.locks,[true,false]);
});
test('timeouts, thrown start and cleanup exceptions always settle and release the transition lock',async()=>{
 const a=fixture(15);assert.equal(await a.gate.go('FoodStation'),false);assert.deepEqual(a.rollbacks,['transition-timeout']);assert(!a.gate.busy);
 const b=fixture();b.gate.adapter.open=()=>{throw Error('start-failed');};assert.equal(await b.gate.go('FoodStation'),false);assert(!b.gate.busy);
 const c=fixture();c.gate.adapter.open=(to,from,ready)=>{queueMicrotask(()=>ready(to));return()=>{throw Error('cleanup-failed');};};assert.equal(await c.gate.go('FoodStation'),false);assert(!c.gate.busy);assert.deepEqual(c.rollbacks,['cleanup-failed']);
});
test('gaze shutdown after Phaser destroys the head releases its texture and observers exactly once',()=>{
 const off=[],removed=[];globalThis.document={removeEventListener:(...a)=>off.push(a)};globalThis.window={removeEventListener:(...a)=>off.push(a)};
 const e=Object.create(BirdGaze.prototype);Object.assign(e,{listeners:[['pointermove',()=>{}]],visibility:()=>{},scene:{head:{scene:undefined,setTexture(){throw Error('destroyed-image-access');}},textures:{exists:()=>true,remove:k=>removed.push(k)}},rig:{keys:{idle:'native'}},texture:{key:'gaze'},focus:{reset(){}}});e.dispose();e.dispose();assert.deepEqual(removed,['gaze']);assert.equal(off.length,3);assert.equal(e.source,null);delete globalThis.document;delete globalThis.window;
});
