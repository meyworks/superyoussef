import {powers,groups} from './domain.js';
import {powerNames} from './food-domain.js';
import {syncAdventure,startRun,ISLAND,eggProgress} from './adventure-domain.js';
export class AdventureInterface{
 constructor(app,hud,shell,image){Object.assign(this,{app,hud,shell,image});}
 icon(name){return `<img draggable="false" alt="" src="${this.app.asset(`adventure/${name}.webp`)}">`;}
 button(id,icon,label,cls=''){return `<button id="${id}" class="adventure-button ${cls}" aria-label="${label}">${icon}<span>${label}</span></button>`;}
 bind(id,fn){const n=document.getElementById(id);if(n)n.onclick=fn;}
 render(screen){
  this.shell.dataset.screen=screen;this.shell.dataset.motion=this.app.save.settings.reducedMotion?'reduced':'full';
  if(screen==='Portal')return this.portal();if(screen==='Reward')return this.reward();
  const r=startRun(this.app.save);
  this.hud.innerHTML=`<header class="adventure-header">${this.button('adventure-pause',this.icon('pause'),'وقفة')}<div class="island-title">جزيرة الديناصورات<small id="adventure-section">الغابة السحرية</small></div><div class="star-counter">${this.image('star')}<b id="adventure-stars">${r.stars.length}/30</b></div></header><p id="adventure-hint" class="adventure-hint" aria-live="polite">يوسف، يلا نكتشف الغابة!</p><div id="rescue-targets"></div><nav class="adventure-controls" aria-label="حركة يوسف"><div>${this.button('move-left',this.icon('left'),'شمال')}${this.button('move-right',this.icon('right'),'يمين')}</div>${this.button('adventure-assist',this.icon('assist'),'مساعدة العصفور','assist-button')}${this.button('move-jump',this.icon('jump'),'نط')}</nav>`;
  this.bind('adventure-pause',()=>this.pause());this.bind('adventure-assist',()=>this.scene()?.requestAssist());
  for(const[id,type]of[['move-left','left'],['move-right','right'],['move-jump','jump']]){
   const node=document.getElementById(id);node.onpointerdown=e=>{e.preventDefault();node.setPointerCapture(e.pointerId);this.scene()?.control(type,true);};
   const stop=()=>this.scene()?.control(type,false);node.onpointerup=stop;node.onpointercancel=stop;node.onlostpointercapture=stop;
   node.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();this.scene()?.control(type,true);}};node.onkeyup=e=>{if(e.key===' '||e.key==='Enter')stop();};
  }
  this.scene()?.syncRescue?.();
 }
 scene(){return this.app.getScene(this.app.screen);}
 portal(){
  if(syncAdventure(this.app.save))this.app.saveNow();const p=powers(this.app.save),a=this.app.save.adventureProgress,unlocked=a.unlockedIds?.includes(ISLAND),resume=a.session&&!a.session.finished;
  this.hud.innerHTML=`<header class="food-header">${this.button('portal-back',this.image('icon-back'),'غرفتي')}<h1>بوابة المغامرة</h1>${this.button('portal-parent',this.image('icon-settings'),'للأهل')}</header><section class="portal-summary"><h2>${a.completedIds.includes(ISLAND)?'نزور صاحبنا تاني!':'صاحب صغير مستنّي يوسف!'}</h2><p id="portal-time">${unlocked?'بوابتك مفتوحة دايمًا':`ميعاد حكايتنا ${this.app.save.settings.evening}`}</p><div class="portal-progress" role="progressbar" aria-label="قدرات اليوم الاختيارية" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.readiness}"><i style="width:${p.readiness}%"></i><b>${p.readiness}%</b></div><small>قدرات سحرية زيادة · اللعب متاح في أي وقت</small></section><div class="portal-powers">${groups.map(g=>`<img class="${p.groups.includes(g)?'earned':''}" src="${this.app.asset(`gameplay/ui/${g}.webp`)}" alt="${powerNames[g]}">`).join('')}</div><nav class="portal-actions">${this.button('portal-start',this.image('icon-play'),resume?'نكمّل المغامرة':unlocked?'يلا المغامرة!':'نلعب دلوقتي','portal-primary')}${a.session?this.button('portal-replay',this.icon('right'),'من الأول'):''}${this.button('portal-room',this.image('icon-home'),'غرفتي')}</nav>`;
  this.bind('portal-back',()=>this.app.navigate('HeroRoom'));this.bind('portal-room',()=>this.app.navigate('HeroRoom'));this.bind('portal-start',()=>this.launch(false));this.bind('portal-replay',()=>this.launch(true));this.bind('portal-parent',()=>this.app.food.parentGate(()=>this.parentSettings()));
 }
 launch(replay){startRun(this.app.save,{replay});this.app.saveNow();this.app.navigate('DinosaurIsland');}
 parentSettings(){
  this.app.modal('ميعاد المغامرة — للأهل',`<p>اللعب الحر متاح من غير أكل مسجل. الميعاد بيضيف ظهور البوابة الليلي، وبعد فتحها بتفضل متاحة.</p><label>ميعاد المغامرة<input id="portal-evening" type="time" value="${this.app.save.settings.evening}"></label><label><input id="portal-assistance" type="checkbox" ${this.app.save.settings.assist?'checked':''}> مساعدة تلقائية في النط</label><label><input id="portal-music" type="checkbox" ${this.app.save.settings.music?'checked':''}> موسيقى الغابة الهادية</label><label><input id="portal-voice" type="checkbox" ${this.app.save.settings.voice?'checked':''}> صوت الحكاية المصري</label><button id="portal-unlock">فتح المغامرة دلوقتي</button><p id="portal-parent-status" role="status"></p><button id="portal-settings-save">حفظ ورجوع</button>`,el=>{
   el.querySelector('#portal-unlock').onclick=()=>{const p=this.app.save.adventureProgress;p.unlockedIds=[...new Set([...(p.unlockedIds||[]),ISLAND])];this.app.saveNow();el.querySelector('#portal-parent-status').textContent='البوابة اتفتحت وهتفضل معاك.';};
   el.querySelector('#portal-settings-save').onclick=()=>{const time=el.querySelector('#portal-evening').value;if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return;Object.assign(this.app.save.settings,{evening:time,assist:el.querySelector('#portal-assistance').checked,voice:el.querySelector('#portal-voice').checked,music:el.querySelector('#portal-music').checked});this.app.saveNow();this.app.closeModal();};
  },true);
 }
 pause(){
  const scene=this.scene();scene.setPaused(true);
  this.app.modal('نرتاح شوية؟',`<p>مغامرتك محفوظة يا يوسف.</p><div class="adventure-dialog-actions">${this.button('adventure-continue',this.image('icon-play'),'نكمّل')}${this.button('adventure-exit',this.image('icon-home'),'غرفتي')}${this.button('adventure-sound',this.image(this.app.save.settings.audio?'icon-sound':'icon-muted'),'الصوت')}</div>`,el=>{
   el.querySelector('#adventure-continue').onclick=()=>this.app.closeModal();el.querySelector('#adventure-exit').onclick=()=>{this.app.closeModal();this.app.navigate('HeroRoom');};el.querySelector('#adventure-sound').onclick=()=>{this.app.setAudio(!this.app.save.settings.audio);el.querySelector('#adventure-sound img').src=this.app.asset(`overhaul/${this.app.save.settings.audio?'icon-sound':'icon-muted'}.png`);};
  },false,()=>scene.setPaused(false));
 }
 reward(){
  const r=this.app.save.adventureProgress.session;
  this.hud.innerHTML=`<header class="reward-heading"><h1>أحسنت يا يوسف!</h1><p>صاحبنا الصغير بقى حر!</p></header><div class="reward-copy"><h2>بيضة الديناصور السحرية</h2><p>صاحبك هيطلع في الأيام الجاية.<br>كنزك هيفضل معاك!</p><b>${r?.stars.length||0} / 30 نجمة اختيارية</b></div><nav class="reward-actions">${this.button('reward-room',this.image('icon-home'),'نرجع غرفتي')}${this.button('reward-replay',this.image('icon-play'),'نلعب تاني')}</nav>`;
  this.bind('reward-room',()=>this.app.navigate('HeroRoom'));this.bind('reward-replay',()=>this.launch(true));
 }
 eggDialog(){const state=eggProgress(this.app.save);if(!state)return;this.app.saveNow();this.app.modal(state.stage===3?'صاحب يوسف الصغير':'كنز جزيرة الديناصورات',`<img class="egg-dialog-art" src="${this.app.asset(`adventure/${state.key}.webp`)}" alt="${state.stage===3?'الديناصور الصغير':'بيضة الديناصور'}"><p>${state.stage===3?'صاحبك بقى معاك دايمًا!':'البيضة بتفتح مع الأيام، حتى لو ما لعبناش كل يوم.'}</p>`,()=>this.app.effect('chirp'));}
}
