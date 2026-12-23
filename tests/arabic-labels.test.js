import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {MIC_LABEL,microphoneLabel} from '../src/pet-text.js';
test('microphone uses the exact shaped-Arabic text and all phases remain readable Unicode',()=>{
 assert.equal(MIC_LABEL,'\u0643\u0644\u0651\u0645\u0646\u064a \u0648\u0623\u0646\u0627 \u0623\u0642\u0644\u0651\u062f\u0643');
 for(const phase of ['off','listening','playback','processing'])assert(!/[\ufffd]|\u0637\u00a7|\u0638\u201e/.test(microphoneLabel(phase,phase!=='off')));
});
test('UTF-8 game source contains no known legacy Arabic mojibake sequences',()=>{
 for(const name of readdirSync(new URL('../src/',import.meta.url)).filter(n=>n.endsWith('.js'))){
  const text=new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(new URL('../src/'+name,import.meta.url)));
  assert(!/\ufffd|\u0637\u00a7|\u0638\u201e|\u0638\u067e|\u0637\u00a8/.test(text),name);
 }
});
