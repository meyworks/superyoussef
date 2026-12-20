export const BIRD_VOICE_PRESETS=Object.freeze({clear:{rate:1.15,brightness:1.5},bird:{rate:1.25,brightness:3},tiny:{rate:1.4,brightness:5}});
export class SpeechEnd{
 constructor(now=0){this.start=now;this.lastVoice=now;this.voiced=0;}
 sample(rms,now,dt=30){if(rms>.018){this.lastVoice=now;this.voiced+=dt;}return now-this.start>8000||this.voiced>240&&now-this.lastVoice>850;}
}
export function rmsOf(values){return Math.sqrt(values.reduce((s,x)=>s+x*x,0)/Math.max(1,values.length));}
export class TalkBack{
 constructor({settings,onState=()=>{},onLevel=()=>{}}){Object.assign(this,{settings,onState,onLevel});this.enabled=false;this.token=0;this.chunks=[];this.level=0;}
 state(phase,message=''){this.phase=phase;this.onState(phase,message);}
 async toggle(){if(this.enabled){this.stop();return;}if(!this.settings().audio){this.state('error','شغّل الصوت الأول عشان تسمع العصفور.');return;}this.enabled=true;await this.listen();}
 async listen(){
  const token=++this.token;if(!this.enabled||document.hidden)return this.stop();
  if(!globalThis.isSecureContext||!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder){this.enabled=false;this.state('error','الميكروفون محتاج النسخة الآمنة HTTPS أو localhost.');return;}
  this.state('permission');
  try{
   this.audio||=new AudioContext();await this.audio.resume();
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
   if(token!==this.token||!this.enabled){stream.getTracks().forEach(t=>t.stop());return;}
   this.stream=stream;this.analyser=this.audio.createAnalyser();this.analyser.fftSize=1024;this.input=this.audio.createMediaStreamSource(stream);this.input.connect(this.analyser);
   const mime=['audio/webm;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));this.recorder=new MediaRecorder(stream,mime?{mimeType:mime}:{});this.chunks=[];
   this.recorder.ondataavailable=e=>{if(token===this.token&&e.data.size)this.chunks.push(e.data);};
   this.recorder.onstop=()=>this.finish(token);this.recorder.start(200);this.state('listening');const vad=new SpeechEnd(performance.now()),samples=new Float32Array(1024);
   this.timer=setInterval(()=>{if(token!==this.token)return;this.analyser.getFloatTimeDomainData(samples);const rms=rmsOf(samples);this.onLevel(Math.min(1,rms*7));if(vad.sample(rms,performance.now())){this.hasVoice=vad.voiced>240;this.recorder?.state==='recording'&&this.recorder.stop();this.releaseCapture();}},30);
  }catch(error){if(token!==this.token)return;this.enabled=false;this.releaseCapture();this.chunks=[];this.state('error',error.name==='NotAllowedError'?'الميكروفون مقفول. تقدر تلعب باللمس عادي.':'مش قادرين نسمع دلوقتي. جرّب الميكروفون تاني.');}
 }
 releaseCapture(){clearInterval(this.timer);this.timer=null;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.input?.disconnect();this.input=null;this.onLevel(0);}
 async finish(token){
  this.releaseCapture();if(token!==this.token||!this.enabled){this.chunks=[];return;}
  if(!this.hasVoice){this.chunks=[];this.state('waiting');this.rearm(token);return;}
  this.state('processing');const blob=new Blob(this.chunks,{type:this.recorder?.mimeType||'audio/webm'});this.chunks=[];
  try{const bytes=await blob.arrayBuffer(),buffer=await this.audio.decodeAudioData(bytes);if(token!==this.token||!this.enabled)return;
   // Only decoded samples in memory: no speech recognition, text conversion, uploads, URLs or storage.
   const preset=BIRD_VOICE_PRESETS.bird,source=this.audio.createBufferSource();source.buffer=buffer;source.playbackRate.value=preset.rate;
   const high=this.audio.createBiquadFilter();high.type='highpass';high.frequency.value=160;
   const bright=this.audio.createBiquadFilter();bright.type='highshelf';bright.frequency.value=1700;bright.gain.value=preset.brightness;
   const vowel=this.audio.createBiquadFilter();vowel.type='peaking';vowel.frequency.value=1100;vowel.Q.value=.65;vowel.gain.value=2;
   const compressor=this.audio.createDynamicsCompressor(),gain=this.audio.createGain();gain.gain.value=.8;this.playAnalyser=this.audio.createAnalyser();this.playAnalyser.fftSize=512;
   source.connect(high).connect(vowel).connect(bright).connect(compressor).connect(this.playAnalyser).connect(gain).connect(this.audio.destination);
   this.output=source;this.state('playback');const values=new Float32Array(512);this.timer=setInterval(()=>{this.playAnalyser.getFloatTimeDomainData(values);this.onLevel(Math.min(1,rmsOf(values)*8));},30);
   source.onended=()=>{clearInterval(this.timer);this.timer=null;source.disconnect();source.buffer=null;this.output=null;this.onLevel(0);if(token===this.token&&this.enabled){this.state('waiting');this.rearm(token);}};source.start();
  }catch{if(token===this.token){this.chunks=[];this.state('error','الصوت ما اتسجلش بوضوح. جرّب تاني.');this.rearm(token);}}
 }
 rearm(token){clearTimeout(this.restart);this.restart=setTimeout(()=>{if(token===this.token&&this.enabled)this.listen();},700);}
 stop(){this.enabled=false;this.token++;clearTimeout(this.restart);this.releaseCapture();if(this.recorder){this.recorder.onstop=null;this.recorder.ondataavailable=null;if(this.recorder.state!=='inactive')this.recorder.stop();this.recorder=null;}if(this.output){this.output.onended=null;try{this.output.stop();}catch{}this.output.disconnect();this.output.buffer=null;this.output=null;}this.chunks=[];this.state('off');}
 dispose(){this.stop();this.audio?.close();this.audio=null;}
}
