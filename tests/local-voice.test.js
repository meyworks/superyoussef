import test from 'node:test';import assert from 'node:assert/strict';import {LocalVoice} from '../src/voice-lines.js';
test('optional Egyptian Arabic feedback selects an installed local voice and respects mute',()=>{
 const prior=[globalThis.speechSynthesis,globalThis.SpeechSynthesisUtterance],spoken=[],settings={audio:true,voice:true};let cancelled=0;
 const local={lang:'ar-EG',localService:true},remote={lang:'ar-EG',localService:false};
 globalThis.speechSynthesis={getVoices:()=>[remote,{lang:'ar-SA',localService:true},local],speak:u=>spoken.push(u),cancel:()=>cancelled++};globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 try{const v=new LocalVoice(()=>settings,x=>x);v.play('power');assert.equal(spoken[0].voice,local);assert.match(spoken[0].text,/يوسف/);v.stop();assert.equal(cancelled,1);settings.audio=false;v.play('power');assert.equal(spoken.length,1);}finally{[globalThis.speechSynthesis,globalThis.SpeechSynthesisUtterance]=prior;}
});
test('unsupported local Arabic narration never selects a remote voice',()=>{const prior=[globalThis.speechSynthesis,globalThis.SpeechSynthesisUtterance];let spoken=0;globalThis.speechSynthesis={getVoices:()=>[{lang:'ar-EG',localService:false},{lang:'en-US',localService:true}],speak:()=>spoken++};globalThis.SpeechSynthesisUtterance=class{};try{new LocalVoice(()=>({audio:true,voice:true}),x=>x).play('foodTravel');assert.equal(spoken,0);}finally{[globalThis.speechSynthesis,globalThis.SpeechSynthesisUtterance]=prior;}});
