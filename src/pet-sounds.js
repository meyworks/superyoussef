let context,master;const buffers=new Map(),pending=new Map();
const names=['happy','surprise','annoyed','excited','tired','laugh','discomfort','yawn','coo','chirp','squeak','ring','shower','splash','pour','rinse','flush','scrub','towel','scratch','wing','wardrobe','transition','drink','swallow','chew','snore','button','reward','lamp','landing'];
export class PetSounds{
 constructor(settings){this.settings=settings;this.nodes=new Map();this.events=[];}
 async ready(){context ||= new AudioContext();context.__petBank=true;if(!master){master=context.createDynamicsCompressor();master.threshold.value=-12;master.knee.value=12;master.ratio.value=4;master.attack.value=.008;master.release.value=.12;const level=context.createGain();level.gain.value=.8;master.connect(level).connect(context.destination);}await context.resume();return context;}
 async load(kind){if(buffers.has(kind))return buffers.get(kind);if(!pending.has(kind))pending.set(kind,fetch(`${import.meta.env.BASE_URL}assets/pet/audio/${kind}.wav`).then(r=>{if(!r.ok)throw Error('Missing local sound');return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)).then(b=>(buffers.set(kind,b),b)).catch(()=>null));return pending.get(kind);}
 prime(){if(!this.settings().audio)return;this.ready().then(()=>Promise.all(names.map(k=>this.load(k)))).catch(()=>{});}
 play(kind='chirp',options={}){
  if(!this.settings().audio)return;if(kind==='button'){const now=performance.now();if(now-(this.lastButtonAt??-1000)<40)return;this.lastButtonAt=now;}const token={cancelled:false,ambient:!!options.ambient};this.nodes.set(token,null);
  this.ready().then(()=>this.load(names.includes(kind)?kind:'chirp')).then(buffer=>{if(!buffer||token.cancelled||!this.settings().audio){this.nodes.delete(token);return;}const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;source.__petGain=gain;source.__petCue=kind;source.loop=!!options.loop;source.playbackRate.value=options.rate||(.97+Math.random()*.06);gain.gain.value=options.volume??.7;source.connect(gain).connect(master);this.nodes.set(token,source);source.onended=()=>{source.disconnect();gain.disconnect();this.nodes.delete(token);};source.start();this.events.push({kind,time:performance.now(),loop:source.loop});this.events=this.events.slice(-100);document.getElementById('shell')?.setAttribute('data-pet-sound',kind);}).catch(()=>this.nodes.delete(token));return token;
 }
 stopToken(token,immediate=false){if(!token)return;token.cancelled=true;try{const source=this.nodes.get(token);if(source){if(immediate)source.stop();else{source.__petGain.gain.setTargetAtTime(0,context.currentTime,.008);source.stop(context.currentTime+.03);}}}catch{}this.nodes.delete(token);}
 stop(){for(const[t]of this.nodes)if(!t.ambient)this.stopToken(t);}
 stopAll(){for(const[t]of this.nodes)this.stopToken(t,true);}
 dispose(){this.stopAll();}
}
