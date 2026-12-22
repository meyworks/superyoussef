import {PET_AUDIO} from './pet-audio-catalog.js';
let context,master;const buffers=new Map(),pending=new Map(),last=new Map(),playing=new Set(),variants=new Map();
export class PetSounds{
 constructor(settings){this.settings=settings;this.nodes=new Map();this.events=[];}
 async ready(){context ||= new AudioContext();context.__petBank=true;if(!master){master=context.createGain();master.gain.value=.8;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-15;limiter.knee.value=6;limiter.ratio.value=3;limiter.attack.value=.01;limiter.release.value=.18;master.connect(limiter).connect(context.destination);}await context.resume();return context;}
 async load(name){if(buffers.has(name))return buffers.get(name);if(!pending.has(name))pending.set(name,fetch(`${import.meta.env.BASE_URL}assets/pet/calm/${name}.wav`).then(r=>{if(!r.ok)throw Error('Missing local clip');return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)).then(b=>(buffers.set(name,b),b)).catch(()=>null));return pending.get(name);}
 prime(){if(!this.settings().audio)return;this.ready().then(()=>Promise.all([...new Set(Object.values(PET_AUDIO).flatMap(c=>c.files))].map(n=>this.load(n)))).catch(()=>{});}
 play(kind,options={}){
  const cue=PET_AUDIO[kind],now=performance.now();if(!cue||!this.settings().audio||now-(last.get(kind)??-10000)<cue.cooldown)return null;
  if(cue.group==='voice'&&now-(last.get('any-voice')??-10000)<2200)return null;
  if(cue.group!=='ambient'&&[...playing].filter(t=>t.group!=='ambient').length>=2)return null;
  if(cue.group==='ambient'&&[...playing].some(t=>t.group==='ambient'))return null;
  last.set(kind,now);if(cue.group==='voice')last.set('any-voice',now);
  const variantKey=cue.group==='voice'?'bird-voice':kind,index=variants.get(variantKey)||0;variants.set(variantKey,index+1);const name=cue.files[index%cue.files.length],token={cancelled:false,ambient:cue.group==='ambient',group:cue.group};this.nodes.set(token,null);playing.add(token);
  this.ready().then(()=>this.load(name)).then(buffer=>{if(!buffer||token.cancelled||!this.settings().audio){this.nodes.delete(token);playing.delete(token);return;}const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;source.__petCue=kind;source.__petAsset=name;source.__petGain=gain;source.loop=!!options.loop&&token.ambient;source.playbackRate.value=1;gain.gain.value=Math.min(cue.gain,options.volume??cue.gain);source.connect(gain).connect(master);this.nodes.set(token,source);source.onended=()=>{source.disconnect();gain.disconnect();this.nodes.delete(token);playing.delete(token);};source.start();if(cue.maxDuration)source.stop(context.currentTime+cue.maxDuration);this.events.push({kind,asset:name,time:performance.now()});this.events=this.events.slice(-60);document.getElementById('shell')?.setAttribute('data-pet-sound',kind);}).catch(()=>{this.nodes.delete(token);playing.delete(token);});return token;
 }
 stopToken(token,immediate=false){if(!token)return;token.cancelled=true;try{const source=this.nodes.get(token);if(source){if(immediate)source.stop();else{source.__petGain.gain.setTargetAtTime(0,context.currentTime,.015);source.stop(context.currentTime+.05);}}}catch{}this.nodes.delete(token);playing.delete(token);}
 stop(){for(const[t]of this.nodes)if(!t.ambient)this.stopToken(t);}
 stopAll(){for(const[t]of this.nodes)this.stopToken(t,true);}
 dispose(){this.stopAll();}
}
