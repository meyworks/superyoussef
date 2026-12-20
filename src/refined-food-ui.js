import {localId} from './ids.js';
import {petRender} from './pet-ui.js';
import {recordConsumedFood,commitFoodChange} from './feeding-actions.js';
import './food-interactions.css';
import {DailyFoodHistory} from './daily-food-history-ui.js';
import {recalculateFoodHistory} from './food-history.js';
import {FoodInterface} from './food-ui.js';
import {powers,dayKey} from './domain.js';
import {availableFoods,allowedFood,todayEntries,powerNames,undoFood,restoreFood,adventureAccess} from './food-domain.js';
import {groups} from './domain.js';
import {playFeeds,reviewCandidates,confirmRealFoods} from './feeding-play.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const firstShelf=['apple','banana','carrot','broccoli','chicken','milk'];
export class RefinedFoodInterface extends FoodInterface{
 render(screen){
  if(screen==='TummyWorld'&&this.petTab&&this.petTab!=='tummy'){petRender(this,this.petTab);return;}
  this.shell.dataset.petRoom='tummy';
  const station=screen==='FoodStation',p=powers(this.app.save),candidates=reviewCandidates(this.app.save),access=adventureAccess(this.app.save);
  const available=availableFoods(this.app.save),order=[...firstShelf,...available.map(f=>f.id).filter(id=>!firstShelf.includes(id))].filter(id=>allowedFood(this.app.save,id));
  this.pages=Math.max(1,Math.ceil(order.length/4));this.page=Math.max(0,Math.min(this.page,this.pages-1));this.foods=order.slice(this.page*4,this.page*4+4).map(id=>this.app.save.catalog.find(f=>f.id===id));
  this.shell.dataset.screen=screen;this.shell.dataset.motion=this.app.save.settings.reducedMotion?'reduced':'full';
  this.hud.innerHTML=`<header class="food-header"><button id="food-back" class="art-button" aria-label="غرفة البطل">${this.legacyImage('icon-back')}</button><h1>${station?'مطبخ يوسف':'عالم العصفور'}</h1><div class="food-tools"><button id="food-sound" class="art-button" aria-label="الصوت" aria-pressed="${!this.app.save.settings.audio}">${this.legacyImage(this.app.save.settings.audio?'icon-sound':'icon-muted')}</button><button id="food-parents" class="art-button parent-entry" aria-label="سجل الأهل وإعدادات الأكل">${this.legacyImage('icon-settings')}${candidates.length?`<span class="parent-count">${candidates.length}</span>`:''}</button></div></header>
  <button id="real-food-record" class="real-food-record" aria-label="أكل النهارده">${this.icon('diary')}<span>أكل النهارده</span></button><div class="discovery-panel" role="progressbar" aria-label="قدرات النهارده" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.readiness}"><span>قدرات النهارده</span><b id="food-readiness">${p.readiness}%</b><div class="magic-progress"><i style="width:${p.readiness}%"></i></div></div>
  ${station?`<p class="kitchen-caption">اختار أكلة واسحبها ليوسف</p><button id="fridge-door-toggle" class="world-target" aria-label="افتح أو اقفل التلاجة"></button><div id="face-tap" aria-hidden="true" class="mouth-drop" style="position:absolute;pointer-events:none"></div><div id="food-shelves">${this.foods.map(f=>`<button id="food-${f.id}" class="world-target food-hit" data-food="${f.id}" aria-label="${esc(f.nameAr)}"></button>`).join('')}</div><button id="food-page-prev" class="shelf-page" aria-label="الأكل السابق" ${this.page===0?'disabled':''}>${this.icon('undo')}</button><button id="food-page-next" class="shelf-page next" aria-label="أكل تاني" ${this.page>=this.pages-1?'disabled':''}>${this.icon('undo')}</button><small id="food-page-label" class="shelf-label">${this.page+1} / ${this.pages}</small>`:
  `<button id="tummy-bird-tap" class="world-target" aria-label="العب مع العصفور"></button><div id="tummy-food-targets"></div><div id="pet-touch-plane" class="pet-touch-plane"></div><button id="tummy-trash" class="tummy-trash" aria-label="اسحب الأكلة هنا عشان تشيلها"><img draggable="false" src="${this.app.asset('food-interactions/trash-bin.webp')}" alt=""><span>شيل الأكلة</span></button><button id="tummy-undo" class="tummy-undo game-action" aria-label="رجّع آخر أكلة اتشالت" hidden>${this.icon('undo')}<span>رجّعها</span></button><p id="tummy-reaction" class="tummy-reaction" aria-live="polite">أهلًا يا يوسف!</p><button id="tummy-powers" class="game-action tummy-powers" aria-label="قدراتي السحرية">${this.icon('fruit')}<span>قدراتي</span></button><div class="power-row" hidden>${groups.map(g=>`<button data-power="${g}" class="power-art ${p.groups.includes(g)?'earned':''}" aria-label="${powerNames[g]}" aria-pressed="${p.groups.includes(g)}">${this.icon(g)}<span>${powerNames[g]}</span></button>`).join('')}</div><button id="night-access" data-available="${access}" class="night-access" aria-label="حكاية المغامرة"><img class="night-thumb" src="${this.app.asset('jungle.webp')}" alt="">${this.legacyImage('map-frame')}<span>${access?'الحكاية جاهزة':'حكاية الليلة'}</span></button>`}
  <nav class="food-nav refined-nav" aria-label="تنقل اللعب">${this.button('food-home','fridge','التلاجة')}${this.button('food-tummy','tummy',station?'العصفور':'نلعب سوا')}<button id="food-room" class="game-action" aria-label="غرفتي">${this.legacyImage('icon-home')}<span>غرفتي</span></button></nav>`;
  const bind=(id,fn)=>{const node=document.getElementById(id);if(node)node.onclick=fn;};
  bind('real-food-record',()=>station?this.go('TummyWorld'):this.childHistory());bind('food-back',()=>this.go('HeroRoom'));bind('food-room',()=>this.go('HeroRoom'));bind('food-home',()=>station?this.scene()?.toggleDoors?.():this.go('FoodStation'));bind('food-tummy',()=>{if(station){this.petTab='tummy';this.go('TummyWorld');}else{this.petTab='play';this.scene()?.pet?.switchRoom('play');this.app.refreshHUD();}});
  bind('tummy-powers',()=>this.powerMenu());bind('food-sound',()=>{this.app.setAudio(!this.app.save.settings.audio);this.render(screen);});bind('food-parents',()=>this.parentGate(()=>this.parentReview()));bind('night-access',()=>this.app.preview());
  for(const node of this.hud.querySelectorAll('[data-power]'))node.onclick=()=>this.powerDialog(node.dataset.power);
  const page=delta=>{if(this.inflight)return;this.scene()?.cancelDrag?.();this.page+=delta;this.render(screen);this.scene()?.refreshFoods?.();};
  bind('food-page-prev',()=>page(-1));bind('food-page-next',()=>page(1));bind('fridge-door-toggle',()=>this.scene()?.toggleDoors?.());
  for(const button of this.hud.querySelectorAll('[data-food]')){
   let pointer=null;
   button.onpointerdown=e=>{const scene=this.scene();if(this.inflight||this.activePointer!=null||scene?.doorsBusy||!scene?.opened)return;e.preventDefault();pointer=e.pointerId;this.activePointer=pointer;button.setPointerCapture(pointer);const r=this.shell.getBoundingClientRect();scene.startDrag(button.dataset.food,e.clientX-r.left,e.clientY-r.top);};
   button.onpointermove=e=>{if(pointer!==e.pointerId)return;const r=this.shell.getBoundingClientRect();this.scene()?.moveDrag?.(e.clientX-r.left,e.clientY-r.top);};
   button.onpointerup=e=>{if(pointer!==e.pointerId)return;pointer=null;this.activePointer=null;button.releasePointerCapture(e.pointerId);const drop=this.scene()?.finishDrag?.();if(!drop)return;if(drop.hit||!drop.moved)this.requestFeed(button.dataset.food,drop);else this.scene()?.returnFood?.(drop);};
   button.onpointercancel=()=>{pointer=null;this.activePointer=null;this.scene()?.cancelDrag?.();};button.onclick=e=>{if(e.detail===0)this.requestFeed(button.dataset.food);};
  }
  const active=this.scene();if(active?.scene?.isActive()&&active.app){if(station)active.syncTargets?.();else {active.refreshHistory?.();active.pet?.bindTouchPlane();}}
 }
 async requestFeed(id,drop){
  if(this.inflight||!allowedFood(this.app.save,id))return;
  this.inflight=true;
  try{const source=this.scene(),token=localId(),completed=await source.feed({foodId:id},drop);if(completed===false)return;commitFoodChange(this.app,save=>recordConsumedFood(save,id,{actionId:token}));this.page=0;this.petTab='tummy';await this.app.navigate('TummyWorld');}
  catch(error){this.app.toast(error.message);this.scene()?.refreshFoods?.();}
  finally{this.inflight=false;}
 }
 powerMenu(){const p=powers(this.app.save);this.app.modal('قدرات يوسف',`<div class="power-grid">${groups.map(g=>`<button class="power-art ${p.groups.includes(g)?'earned':''}" data-power="${g}" aria-label="${powerNames[g]}">${this.icon(g)}<span>${powerNames[g]}</span></button>`).join('')}</div>`,el=>{for(const b of el.querySelectorAll('[data-power]'))b.onclick=()=>this.powerDialog(b.dataset.power);});}
 historyEditor(){return this.history||(this.history=new DailyFoodHistory(this));}
 childHistory(){
  const entries=todayEntries(this.app.save).filter(e=>e.confirmed).slice().reverse();
  this.app.modal('أكل النهارده',`<p>المس أكلة والعصفور يروح يلعب معاها. اسحبها للسلة لو اتسجلت بالغلط.</p><div class="child-food-history">${entries.map(e=>`<button data-room-food="${e.id}" aria-label="${esc(this.app.save.catalog.find(f=>f.id===e.foodId).nameAr)}">${this.foodImage(e.foodId)}<span>${esc(this.app.save.catalog.find(f=>f.id===e.foodId).nameAr)}</span></button>`).join('')||'<p>الأكلات بتظهر هنا لما تأكّل يوسف.</p>'}</div>`,el=>{for(const button of el.querySelectorAll('[data-room-food]'))button.onclick=()=>{this.app.closeModal();this.scene()?.focusFood?.(button.dataset.roomFood);};});
 }
 diary(){return this.parentGate(()=>this.historyEditor().open());}
 undoLast(){return this.parentGate(()=>{const entry=todayEntries(this.app.save).filter(e=>e.confirmed).at(-1);if(entry)this.historyEditor().confirmDelete(entry.id);else this.app.toast('مفيش سجل حقيقي نحذفه النهارده.');});}
 parentGate(onUnlock,options={}){if(this.parentSession)return onUnlock();return super.parentGate(()=>{this.parentSession=true;onUnlock();},options);}
 parentReview(message=''){
  const candidates=reviewCandidates(this.app.save),others=availableFoods(this.app.save).filter(f=>!candidates.some(c=>c.id===f.id)),p=powers(this.app.save),entries=todayEntries(this.app.save),plays=playFeeds(this.app.save);
  this.app.modal('سجل الأهل',`<p>الأكلات اللي يوسف بيأكّلها بتتسجل على طول. هنا تقدر تراجع السجل وتصححه، أو تضيف أكلة بنفسك.</p><div class="record-summary"><b id="parent-readiness">${p.readiness}%</b><span>${entries.filter(e=>e.confirmed).length} سجل مؤكد · ${p.groups.length} قدرات</span></div><button id="review-diary">سجل أكل النهارده — تعديل أو حذف</button><p role="status" id="batch-result">${esc(message)}</p><label>دور على أكلة<input id="real-food-search" type="search" placeholder="اسم الأكلة" autocomplete="off"></label><div class="real-food-review">${candidates.length?candidates.map(f=>`<label>${this.foodImage(f.id)}<input type="checkbox" data-real-food="${f.id}">${esc(f.nameAr)}</label>`).join(''):'<p>كل الأكلات الجديدة اتسجلت تلقائيًا.</p>'}</div><details class="real-food-other" ${!candidates.length?'open':''}><summary>إضافة أكلة للسجل من الأهل</summary><div class="real-food-review">${others.map(f=>`<label>${this.foodImage(f.id)}<input type="checkbox" data-real-food="${f.id}">${esc(f.nameAr)}</label>`).join('')}</div></details><button id="confirm-real-foods" ${!candidates.length&&!others.length?'disabled':''}>تأكيد الأكل المختار</button><button id="review-settings">اختيارات الأكل والمغامرة</button><button id="review-undo" ${!entries.some(e=>e.confirmed)?'disabled':''}>حذف آخر سجل حقيقي</button>${this.app.save.foodExperience?.lastUndo?'<button id="review-restore">استرجاع آخر حذف</button>':''}<details class="record-diagnostics"><summary>حالة سجل اليوم</summary><p>اليوم: ${dayKey(new Date(),this.app.save.settings.timezone)} · المنطقة: ${esc(this.app.save.settings.timezone||'حسب الجهاز')}</p><p>لعب خيالي: ${plays.length} · سجلات مستنية تأكيد: ${entries.filter(e=>!e.confirmed).length} · مؤكد: ${entries.filter(e=>e.confirmed).length}</p><small dir="ltr">${esc(location.origin)}</small><p>القدرات بتتحسب من السجلات المؤكدة بس. تغيير عنوان الموقع بين localhost و127.0.0.1 بيفتح تخزين متصفح مختلف.</p></details><button id="parent-review-done">حفظ ورجوع للعب</button>`,el=>{
   el.querySelector('#real-food-search').oninput=e=>{const q=e.target.value.trim().toLocaleLowerCase();for(const label of el.querySelectorAll('.real-food-review label')){const id=label.querySelector('[data-real-food]').dataset.realFood;label.hidden=!!q&&!((label.textContent+' '+id).toLocaleLowerCase().includes(q));}if(q)el.querySelector('.real-food-other').open=true;};
   el.querySelector('#confirm-real-foods').onclick=()=>{const ids=[...el.querySelectorAll('[data-real-food]:checked')].map(n=>n.dataset.realFood);if(!ids.length){el.querySelector('#batch-result').textContent='اختار الأكل اللي اتاكل فعلًا، أو ارجع للعب.';return;}const records=confirmRealFoods(this.app.save,ids);this.app.saveNow();this.app.refreshHUD();this.parentReview(`اتأكد ${records.length} سجل. الاستعداد ${powers(this.app.save).readiness}%.`);};
   el.querySelector('#review-diary').onclick=()=>this.diary();el.querySelector('#review-settings').onclick=()=>this.parentSettings();
   el.querySelector('#review-undo').onclick=()=>{const entry=todayEntries(this.app.save).filter(e=>e.confirmed).at(-1);if(entry)this.historyEditor().confirmDelete(entry.id);};
   el.querySelector('#review-restore')?.addEventListener('click',()=>{restoreFood(this.app.save);recalculateFoodHistory(this.app.save);this.app.saveNow();this.app.refreshHUD();this.parentReview('اترجع السجل المحذوف.');});
   el.querySelector('#parent-review-done').onclick=()=>this.app.closeModal();
  },true);
 }
}

