import test from 'node:test';
import assert from 'node:assert/strict';
import {frameAt,frameCharacterLayout} from '../src/frame-character-timeline.js';
test('complete-frame playback advances, clamps and respects reduced motion',()=>{
 const frames=[0,5,8,5,0];
 assert.equal(frameAt(frames,24,0),0);assert.equal(frameAt(frames,24,90),8);
 assert.equal(frameAt(frames,24,900),0);assert.equal(frameAt(frames,24,90,true),0);
 assert.equal(frameAt(frames,24,-10),0);
});
test('fixed complete-frame anchor fits the three approved portrait sizes',()=>{
 for(const[w,h]of[[360,800],[390,844],[412,915]]){
  const l=frameCharacterLayout(w,h);
  assert(l.top+30*l.scale>70,'hair below header');
  assert.equal(l.top+1510*l.scale,l.baseline);
  assert(l.baseline<h-100,'soles clear dock');
  assert(l.left+140*l.scale>=0,'wave fits left margin');
  assert(l.left+825*l.scale<w,'resting hand fits right margin');
 }
});
