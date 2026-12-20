import {availableFoods} from './food-domain.js';
import {powers} from './domain.js';
import {recordedToday,deleteTodayRecord,correctTodayRecord,undoRecordedDeletion} from './food-history.js';
import './food-history.css';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inputTime=value=>{const d=new Date(value),pad=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;};

export class DailyFoodHistory{
 constructor(food){this.food=food;this.app=food.app;this.scroll=0;this.message='';}
 time(entry){return new Date(entry.timestamp).toLocaleTimeString('ar-EG',{timeZone:this.app.save.settings.timezone||undefined,hour:'2-digit',minute:'2-digit'});}
 remember(){this.scroll=document.querySelector('#overlay .dialog-interior')?.scrollTop||0;}
 refresh(){this.app.refreshHUD();const scene=this.food.scene();scene?.refreshHistory?.();scene?.syncTargets?.();}
 change(action){
  const save=this.app.save,before={diaryEntries:structuredClone(save.diaryEntries),foodExperience:save.foodExperience?structuredClone(save.foodExperience):undefined};
  try{action(save);if(!this.app.saveNow())throw Error('الحفظ مش متاح دلوقتي. التغيير ما اتعملش.');this.app.voice.stop();this.refresh();return true;}
  catch(error){save.diaryEntries=before.diaryEntries;save.foodExperience=before.foodExperience;this.error=error.message;this.refresh();return false;}
 }
 open(message=this.message){
  if(!this.food.parentSession)return this.food.parentGate(()=>this.open(message));
  this.message=message;const entries=recordedToday(this.app.save),p=powers(this.app.save),undo=this.app.save.foodExperience?.lastUndo;
  this.app.modal('سجل أكل النهارده',`<section class="daily-history"><p>دي الأكلات المتسجلة إنها اتاكلت فعلًا. كل سطر سجل لوحده؛ اللعب الخيالي منفصل.</p><div class="record-summary"><b id="history-readiness">${p.readiness}%</b><span>${entries.length} سجل حقيقي · ${p.groups.length} قدرات</span></div><p id="history-message" role="status" aria-live="polite">${esc(message)}</p><div class="daily-history-list">${entries.length?entries.map(entry=>{const food=this.app.save.catalog.find(f=>f.id===entry.foodId);return `<article class="history-entry" data-history-entry="${esc(entry.id)}"><div class="history-food">${this.food.foodImage(entry.foodId)}<div><h2>${esc(food.nameAr)}</h2><time datetime="${esc(entry.timestamp)}">اتسجلت الساعة ${esc(this.time(entry))}</time></div></div><div class="history-actions"><button data-history-replace="${esc(entry.id)}">تغيير الأكلة</button><button class="history-danger" data-history-delete="${esc(entry.id)}">حذف السجل</button></div></article>`;}).join(''):'<p id="history-empty">مفيش أكل حقيقي متسجل النهارده. اللعب والكنوز زي ما هم.</p>'}</div></section>${undo?.confirmed?`<button id="history-undo" data-modal-footer>تراجع عن آخر حذف — ${esc(this.app.save.catalog.find(f=>f.id===undo.foodId)?.nameAr)}</button>`:''}<button id="history-done" data-modal-footer>رجوع لسجل الأهل</button>`,el=>{
   for(const button of el.querySelectorAll('[data-history-delete]'))button.onclick=()=>{this.remember();this.confirmDelete(button.dataset.historyDelete);};
   for(const button of el.querySelectorAll('[data-history-replace]'))button.onclick=()=>{this.remember();this.replace(button.dataset.historyReplace);};
   el.querySelector('#history-undo')?.addEventListener('click',()=>{this.remember();const ok=this.change(save=>{if(!undoRecordedDeletion(save))throw Error('مفيش حذف متاح نرجعه.');});this.open(ok?'رجّعنا السجل واتحسبت القدرات تاني.':this.error);});
   el.querySelector('#history-done').onclick=()=>this.food.parentReview();
   requestAnimationFrame(()=>{const body=el.querySelector('.dialog-interior');if(body)body.scrollTop=this.scroll;});
  },true);
 }
 confirmDelete(id){
  if(!this.food.parentSession)return this.food.parentGate(()=>this.confirmDelete(id));
  const entry=recordedToday(this.app.save).find(e=>e.id===id);if(!entry)return this.open('السجل اتغيّر. راجع قائمة النهارده.');
  const name=this.app.save.catalog.find(f=>f.id===entry.foodId).nameAr;
  this.app.modal('نحذف السجل ده؟',`<div class="history-confirm"><div class="history-food">${this.food.foodImage(entry.foodId)}<div><h2>${esc(name)}</h2><time datetime="${esc(entry.timestamp)}">الساعة ${esc(this.time(entry))}</time></div></div><p>هنشيل السجل ده بس من الأكل الحقيقي. تقدر ترجعه بزر «تراجع عن آخر حذف». اللعب الخيالي والكنوز محفوظين.</p></div><button id="history-cancel" data-modal-footer>إلغاء — سيب السجل</button><button class="history-danger" id="history-delete-confirm" data-modal-footer>أيوه، احذف السجل</button>`,el=>{
   el.querySelector('#history-cancel').onclick=()=>this.open();
   el.querySelector('#history-delete-confirm').onclick=()=>{const ok=this.change(save=>deleteTodayRecord(save,id));this.open(ok?`اتحذف سجل ${name}. تقدر ترجعه من زر التراجع تحت.`:this.error);};
  },true);
 }
 replace(id){
  if(!this.food.parentSession)return this.food.parentGate(()=>this.replace(id));
  const entry=recordedToday(this.app.save).find(e=>e.id===id);if(!entry)return this.open('السجل اتغيّر. راجع قائمة النهارده.');
  const original=this.app.save.catalog.find(f=>f.id===entry.foodId),choices=availableFoods(this.app.save);if(!choices.some(f=>f.id===entry.foodId))choices.unshift(original);
  let selected=entry.foodId;
  this.app.modal('نصحّح الأكلة',`<section class="history-replace"><div class="history-food">${this.food.foodImage(entry.foodId)}<div><h2>بدل ${esc(original.nameAr)}</h2><time>نفس وقت السجل: ${esc(this.time(entry))}</time></div></div><p>اختار الأكلة الصح. ده تصحيح لنفس السجل، مش أكلة زيادة.</p><label for="history-food-search">دور على الأكلة<input id="history-food-search" type="search" autocomplete="off" placeholder="اسم الأكلة"></label><p id="history-selection" role="status">المختار: ${esc(original.nameAr)}</p><div class="history-food-picker" role="radiogroup" aria-label="الأكلة الصحيحة">${choices.map(f=>`<button class="history-food-choice" role="radio" aria-checked="${f.id===selected}" data-history-food="${f.id}" data-search="${esc(f.nameAr+' '+f.id)}">${this.food.foodImage(f.id)}<span>${esc(f.nameAr)}</span></button>`).join('')}</div><details class="history-details"><summary>تعديل الوقت أو الملاحظة (اختياري)</summary><label>التاريخ والوقت حسب الجهاز<input id="history-time" type="datetime-local" value="${inputTime(entry.timestamp)}"></label><label>ملاحظة للأهل<input id="history-note" maxlength="250" value="${esc(entry.note)}"></label></details><p id="history-edit-error" role="status"></p></section><button id="history-cancel" data-modal-footer>إلغاء</button><button id="history-save" data-modal-footer disabled>حفظ التصحيح</button>`,el=>{
   const time=el.querySelector('#history-time'),note=el.querySelector('#history-note'),save=el.querySelector('#history-save');
   const dirty=()=>{save.disabled=selected===entry.foodId&&time.value===inputTime(entry.timestamp)&&note.value===String(entry.note||'');};
   for(const button of el.querySelectorAll('[data-history-food]'))button.onclick=()=>{selected=button.dataset.historyFood;for(const b of el.querySelectorAll('[data-history-food]'))b.setAttribute('aria-checked',String(b===button));el.querySelector('#history-selection').textContent='المختار: '+this.app.save.catalog.find(f=>f.id===selected).nameAr;dirty();};
   el.querySelector('#history-food-search').oninput=event=>{const query=event.target.value.trim().toLocaleLowerCase();for(const button of el.querySelectorAll('[data-history-food]'))button.hidden=!!query&&!button.dataset.search.toLocaleLowerCase().includes(query);};
   time.oninput=dirty;note.oninput=dirty;el.querySelector('#history-cancel').onclick=()=>this.open();
   save.onclick=()=>{const date=new Date(time.value);if(!time.value||!Number.isFinite(date.getTime())){el.querySelector('#history-edit-error').textContent='راجع التاريخ والوقت الأول.';return;}const timestamp=time.value===inputTime(entry.timestamp)?entry.timestamp:date.toISOString();const ok=this.change(state=>correctTodayRecord(state,id,{foodId:selected,timestamp,note:note.value}));if(ok)this.open('اتصححت الأكلة في نفس السجل، والقدرات اتحسبت تاني.');else el.querySelector('#history-edit-error').textContent=this.error;};
  },true);
 }
}
