// Short original synthesized effects; no speech synthesis substitutes for recorded talk-back.
export class PetSounds{
 constructor(settings){this.settings=settings;this.nodes=new Set();}
 play(kind='chirp'){
  if(!this.settings().audio)return;this.ctx||=new AudioContext();this.ctx.resume();const now=this.ctx.currentTime;
  const tones={chirp:[920,1450,.13],coo:[420,680,.24],squeak:[1300,450,.18],ring:[700,1100,.3],flush:[180,70,.65],pour:[600,250,.5],scratch:[1800,450,.24]};const[f,to,duration]=tones[kind]||tones.chirp;
  const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=kind==='scratch'?'sawtooth':'sine';o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(to,now+duration);g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(kind==='scratch'?.035:.1,now+.015);g.gain.exponentialRampToValueAtTime(.001,now+duration);o.connect(g).connect(this.ctx.destination);this.nodes.add(o);o.onended=()=>{this.nodes.delete(o);o.disconnect();g.disconnect();};o.start();o.stop(now+duration+.02);
 }
 stop(){for(const o of this.nodes){try{o.stop();}catch{}}this.nodes.clear();}
 dispose(){this.stop();this.ctx?.close();}
}
