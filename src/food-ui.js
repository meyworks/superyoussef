import {groups,powers,dayKey} from './domain.js';
import {categoryNames,powerNames,availableFoods,allowedFood,beginFood,confirmFood,undoFood,restoreFood,editFood,todayEntries,adventureAccess,unlockAdventure,setMixedTags} from './food-domain.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inputTime=value=>{const d=new Date(value),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;};
export class FoodInterface{
 constructor(app,hud,shell,legacyImage){this.app=app;this.hud=hud;this.shell=shell;this.legacyImage=legacyImage;this.category='fruit';this.page=0;this.selected=null;this.inflight=false;}
 foodImage(id,alt=''){return `<img draggable="false" src="${this.app.asset(`gameplay/foods/${id}.webp`)}" alt="${esc(alt)}">`;}
 icon(key,alt=''){return `<img draggable="false" src="${this.app.asset(`gameplay/ui/${key}.webp`)}" alt="${esc(alt)}">`;}
 button(id,icon,label,extra=''){return `<button class="game-action" id="${id}" aria-label="${esc(label)}" ${extra}>${this.icon(icon)}<span>${esc(label)}</span></button>`;}
 scene(){return this.app.getScene(this.app.screen);}
 render(screen){
  const station=screen==='FoodStation',categories=Object.keys(categoryNames).filter(c=>availableFoods(this.app.save,c).length);
  let p=powers(this.app.save);
  const arrival=todayEntries(this.app.save).find(e=>e.id===this.app.save.foodExperience?.lastEntryId&&e.confirmed);
  if(station&&this.inflight&&this.presentationPowers)p=this.presentationPowers;
  else if(screen==='TummyWorld'&&arrival&&this.app.save.foodExperience?.arrivalSeen!==arrival.id)p=powers({...this.app.save,diaryEntries:this.app.save.diaryEntries.filter(e=>e.id!==arrival.id)});
  if(!categories.includes(this.category))this.category=categories[0]||'fruit';
  const foods=availableFoods(this.app.save,this.category),pages=Math.max(1,Math.ceil(foods.length/6));this.page=Math.min(this.page,pages-1);this.foods=foods.slice(this.page*6,this.page*6+6);
  if(this.selected&&!allowedFood(this.app.save,this.selected))this.selected=null;
  const selected=this.app.save.catalog.find(f=>f.id===this.selected),access=adventureAccess(this.app.save);
  this.shell.dataset.screen=screen;this.shell.dataset.motion=this.app.save.settings.reducedMotion?'reduced':'full';
  this.hud.innerHTML=`<header class="food-header"><button id="food-back" class="art-button" aria-label="غرفة البطل">${this.legacyImage('icon-back')}</button><h1>${station?'مطبخ يوسف':'عالم العصفور'}</h1><div class="food-tools"><button id="food-sound" class="art-button" aria-label="الصوت" aria-pressed="${!this.app.save.settings.audio}">${this.legacyImage(this.app.save.settings.audio?'icon-sound':'icon-muted')}</button><button id="food-parents" class="art-button" aria-label="إعدادات الأكل للأهل">${this.legacyImage('icon-settings')}</button></div></header>
   <div class="discovery-panel" role="progressbar" aria-label="اكتشافات النهارده" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.readiness}"><span>اكتشافات النهارده</span><b id="food-readiness">${p.readiness}%</b><div class="magic-progress"><i style="width:${p.readiness}%"></i></div></div>
   ${station?`<p class="kitchen-caption">الأكل اللي اتاكل فعلاً</p><button id="fridge-door-toggle" class="world-target" aria-label="افتح أو اقفل التلاجة"></button><button id="face-tap" class="world-target mouth-drop" aria-label="أكّل يوسف الاختيار ده"></button><div id="food-shelves">${this.foods.map(f=>`<button class="world-target food-hit" id="food-${f.id}" data-food="${f.id}" aria-label="${esc(f.nameAr)}"><span>${esc(f.nameAr)}</span></button>`).join('')}</div>
    <div class="food-category-rail" aria-label="أقسام الأكل">${categories.map(c=>{const f=availableFoods(this.app.save,c)[0];return `<button class="category-art ${c===this.category?'chosen':''}" data-category="${c}" aria-label="${categoryNames[c]}" aria-pressed="${c===this.category}">${this.foodImage(f.id)}<span>${categoryNames[c]}</span></button>`;}).join('')}</div>
    <div class="food-selection">${this.button('food-page-prev','undo','السابق',this.page===0?'disabled':'')}<div class="selected-preview">${selected?this.foodImage(selected.id)+`<b>${esc(selected.nameAr)}</b>`:'<b>اختار ولمس يوسف</b>'}</div>${this.button('feed-selected','confirm','اتاكل فعلاً',!selected||this.inflight?'disabled':'')}${pages>1?this.button('food-page-next','undo','التالي',this.page===pages-1?'disabled':''):''}</div>`:
    `<button id="tummy-bird-tap" class="world-target" aria-label="العب مع العصفور"></button><div id="tummy-food-targets"></div><p id="tummy-reaction" class="tummy-reaction" aria-live="polite">أهلًا يا يوسف!</p><div class="power-row">${groups.map(g=>`<button data-power="${g}" class="power-art ${p.groups.includes(g)?'earned':''}" aria-label="${powerNames[g]}" aria-pressed="${p.groups.includes(g)}">${this.icon(g)}<span>${powerNames[g]}</span></button>`).join('')}</div><button id="night-access" class="night-access" aria-label="حكاية المغامرة"><img class="night-thumb" src="${this.app.asset('jungle.webp')}" alt="">${this.legacyImage('map-frame')}<span>${access?'وقت الحكاية جاهز':'حكاية الليلة'}</span></button>`}
    <nav class="food-nav" aria-label="تنقل اللعب">${this.button('food-home','fridge','التلاجة')}${this.button('food-tummy','tummy','عالم العصفور')}${this.button('food-diary','diary','سجل اليوم')}${this.button('food-undo','undo','تراجع')}</nav>`;
  const bind=(id,fn)=>{const n=document.getElementById(id);if(n)n.onclick=fn;};
  bind('food-sound',()=>{this.app.setAudio(!this.app.save.settings.audio);this.render(screen);});
  bind('food-back',()=>this.go('HeroRoom'));bind('food-home',()=>this.go('FoodStation'));bind('food-tummy',()=>this.go('TummyWorld'));bind('food-parents',()=>this.parentGate(()=>this.parentSettings()));bind('food-diary',()=>this.parentGate(()=>this.diary()));bind('food-undo',()=>this.undoLast());
  bind('night-access',()=>this.app.preview());
  this.hud.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>this.powerDialog(b.dataset.power));
  this.hud.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{if(this.inflight)return;this.category=b.dataset.category;this.page=0;this.selected=null;this.render(screen);this.scene()?.refreshFoods?.();});
  bind('food-page-prev',()=>{if(this.page>0){this.page--;this.render(screen);this.scene()?.refreshFoods?.();}});bind('food-page-next',()=>{this.page++;this.render(screen);this.scene()?.refreshFoods?.();});
  bind('fridge-door-toggle',()=>this.scene()?.toggleDoors?.());bind('face-tap',()=>this.requestFeed(this.selected));bind('feed-selected',()=>this.requestFeed(this.selected));
  for(const button of this.hud.querySelectorAll('[data-food]')){
   let active=null,moved=false;
   button.onpointerdown=e=>{if(this.inflight||this.scene()?.doorsBusy||!this.scene()?.opened)return;e.preventDefault();active=e.pointerId;moved=false;button.setPointerCapture(e.pointerId);const rect=this.shell.getBoundingClientRect();this.scene()?.startDrag?.(button.dataset.food,e.clientX-rect.left,e.clientY-rect.top);};
   button.onpointermove=e=>{if(active!==e.pointerId)return;const rect=this.shell.getBoundingClientRect();moved=this.scene()?.moveDrag?.(e.clientX-rect.left,e.clientY-rect.top)||moved;};
   button.onpointerup=e=>{if(active!==e.pointerId)return;active=null;button.releasePointerCapture(e.pointerId);const hit=this.scene()?.finishDrag?.();this.select(button.dataset.food);if(moved&&hit)this.requestFeed(button.dataset.food);};
   button.onpointercancel=()=>{active=null;this.scene()?.cancelDrag?.();};button.onclick=e=>{if(e.detail===0)this.select(button.dataset.food);};
  }
  const activeScene=this.scene();if(activeScene?.scene?.isActive()&&activeScene.app){if(screen==='TummyWorld')activeScene.refreshHistory?.();else activeScene.syncTargets?.();}
 }
 go(screen){if(!this.inflight)this.app.navigate(screen);}
 select(id){if(!allowedFood(this.app.save,id))return;this.selected=id;this.app.effect('tap');this.render('FoodStation');this.scene()?.setSelected?.(id);}
 async requestFeed(id){
  if(!id||this.inflight||!allowedFood(this.app.save,id))return;
  this.inflight=true;this.presentationPowers=powers(this.app.save);const entry=beginFood(this.app.save,id);this.app.saveNow();
  const food=this.app.save.catalog.find(f=>f.id===id);
  this.parentGate(async()=>{
   try{confirmFood(this.app.save,entry.id);}catch{this.cancelEntry(entry);this.app.closeModal();return;}
   this.app.save.foodExperience={...this.app.save.foodExperience,lastEntryId:entry.id};this.app.saveNow();this.app.closeModal();
   this.render('FoodStation');await this.scene().feed(entry);this.inflight=false;this.selected=null;await this.app.navigate('TummyWorld');
  },{food,onCancel:()=>{if(!entry.confirmed)this.cancelEntry(entry);}});
 }
 cancelEntry(entry){this.app.save.diaryEntries=this.app.save.diaryEntries.filter(e=>e.id!==entry.id||e.confirmed);this.app.saveNow();this.inflight=false;if(this.app.screen==='FoodStation')this.render('FoodStation');}
 parentGate(onUnlock,{food,onCancel}={}){
  const hasPin=!!this.app.save.settings.pin;
  this.app.modal(food?'للأهل: تأكيد الأكل':'دخول الأهل',`${food?this.foodImage(food.id,food.nameAr)+`<h2>${esc(food.nameAr)}</h2><label><input id="actual-food" type="checkbox"> اتاكل بالفعل في الحقيقة</label><p>دي لعبة تسجيل، مش طلب من يوسف ياكل أكتر.</p>`:''}<p>${hasPin?'اكتب رمز الأهل على الجهاز ده.':'اختار رمز أهل من ٤ أرقام للجهاز ده.'}</p><label>رمز الأهل<input id="parent-pin" inputmode="numeric" type="password" maxlength="4" autocomplete="off"></label>${!hasPin?'<label>اكتبه تاني<input id="parent-pin-repeat" inputmode="numeric" type="password" maxlength="4" autocomplete="off"></label>':''}<p class="parent-error" id="parent-error" role="status"></p><button id="parent-continue">${food?'تأكيد وتشغيل الحركة':'دخول'}</button><small>رمز محلي بسيط، مش حماية كاملة للجهاز.</small>`,el=>{
   el.querySelector('#parent-continue').onclick=()=>{const pin=el.querySelector('#parent-pin').value,error=el.querySelector('#parent-error');if(!/^\d{4}$/.test(pin)||(hasPin?pin!==String(this.app.save.settings.pin):pin!==el.querySelector('#parent-pin-repeat').value)){error.textContent='راجع الرمز، لازم ٤ أرقام متطابقة.';return;}if(food&&!el.querySelector('#actual-food').checked){error.textContent='أكد إن الأكل اتاكل فعلًا، أو اقفل للرجوع.';return;}if(!hasPin){this.app.save.settings.pin=pin;this.app.saveNow();}onUnlock();};
  },true,onCancel);
 }
 parentSettings(){
  const s=this.app.save.settings;
  this.app.modal('الأكل والمغامرة — للأهل',`<p>اختار الأطعمة اللي تظهر ليوسف. الفول والطعمية مش موجودين في المكتبة.</p><div class="parent-food-list">${this.app.save.catalog.map(f=>`<label><input type="checkbox" data-enabled="${f.id}" ${allowedFood(this.app.save,f.id)?'checked':''}>${this.foodImage(f.id)}${esc(f.nameAr)}</label>`).join('')}</div><label>هدف الاحتفال بالقدرات<select id="food-target">${[3,4,5,6].map(n=>`<option ${n===s.target?'selected':''}>${n}</option>`).join('')}</select></label><p>هدف خيالي في اللعبة؛ مش توصية غذائية ومش شرط للعب.</p><label>إخفاء شكل الأكل تدريجيًا بعد كام دقيقة؟<input id="food-fade" type="number" min="5" max="180" value="${s.fadeMinutes}"></label><label>وقت الحكاية<input id="food-evening" type="time" value="${s.evening}"></label><label>نوم العصفور<input id="food-bedtime" type="time" value="${s.bedtime}"></label><label>المنطقة الزمنية (فاضي = الجهاز)<input id="food-timezone" value="${esc(s.timezone)}" placeholder="Africa/Cairo"></label><label><input id="food-voice" type="checkbox" ${s.voice?'checked':''}> تعليقات عربية بصوت الجهاز المحلي لو متاح</label><fieldset><legend>مكونات أكل البيت — يراجعها الأهل</legend><p>مفيش مكونات متفترضة للشوربة أو المحشي أو الملوخية.</p>${this.app.save.catalog.filter(f=>f.category==='mixed').map(f=>`<div class="mixed-tags"><b>${f.nameAr}</b>${groups.map(g=>`<label><input type="checkbox" data-mixed="${f.id}" value="${g}" ${f.tags.includes(g)?'checked':''}>${powerNames[g]}</label>`).join('')}</div>`).join('')}</fieldset><button id="food-unlock">فتح حكاية النهارده يدويًا</button><button id="food-open-diary">سجل النهارده</button><p id="food-settings-error" role="status"></p><button id="food-settings-save">حفظ ورجوع</button>`,el=>{
   el.querySelector('#food-unlock').onclick=()=>{unlockAdventure(this.app.save);this.app.saveNow();el.querySelector('#food-settings-error').textContent='الحكاية متاحة النهارده، مهما كان الأكل المسجل.';};
   el.querySelector('#food-open-diary').onclick=()=>this.diary();
   el.querySelector('#food-settings-save').onclick=()=>{
    const timezone=el.querySelector('#food-timezone').value.trim(),fade=Number(el.querySelector('#food-fade').value),evening=el.querySelector('#food-evening').value,bedtime=el.querySelector('#food-bedtime').value;
    try{if(timezone)new Intl.DateTimeFormat('en',{timeZone:timezone});if(!Number.isFinite(fade)||fade<5||fade>180||![evening,bedtime].every(v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v)))throw Error();}catch{el.querySelector('#food-settings-error').textContent='راجع الوقت والمنطقة الزمنية ودقايق العرض (٥–١٨٠).';return;}
    for(const box of el.querySelectorAll('[data-enabled]')){const f=this.app.save.catalog.find(f=>f.id===box.dataset.enabled);f.enabled=box.checked;}
    s.foodExclusions=[...el.querySelectorAll('[data-enabled]:not(:checked)')].map(b=>b.dataset.enabled);s.target=Number(el.querySelector('#food-target').value);s.fadeMinutes=fade;s.evening=evening;s.bedtime=bedtime;s.timezone=timezone;s.voice=el.querySelector('#food-voice').checked;
    for(const f of this.app.save.catalog.filter(f=>f.category==='mixed'))setMixedTags(this.app.save,f.id,[...el.querySelectorAll(`[data-mixed="${f.id}"]:checked`)].map(b=>b.value));
    this.app.saveNow();this.app.closeModal();this.app.refreshHUD();this.scene()?.refreshFoods?.();this.scene()?.refreshHistory?.();
   };
  },true);
 }
 diary(){
  const entries=todayEntries(this.app.save).slice().reverse();
  this.app.modal('سجل أكل النهارده',`<p>التأكيد والتعديل للأهل. التراجع بيعيد حساب القدرات من السجل.</p>${entries.length?entries.map(e=>{const f=this.app.save.catalog.find(f=>f.id===e.foodId),id=esc(e.id);return `<article class="diary-entry" data-entry="${id}">${this.foodImage(e.foodId)}<b>${esc(f.nameAr)}</b><small>${esc(new Date(e.timestamp).toLocaleTimeString('ar-EG',{timeZone:this.app.save.settings.timezone||undefined,hour:'2-digit',minute:'2-digit'}))} — ${e.confirmed?'مؤكد':'مستني التأكيد'}</small><label>تصحيح الأكل<select data-entry-food="${id}">${this.app.save.catalog.map(item=>`<option value="${item.id}" ${item.id===e.foodId?'selected':''}>${esc(item.nameAr)}</option>`).join('')}</select></label><label>التاريخ والوقت حسب الجهاز<input type="datetime-local" data-time="${id}" value="${inputTime(e.timestamp)}"></label><label>ملاحظة<input data-note="${id}" maxlength="250" value="${esc(e.note)}"></label>${!e.confirmed?`<button data-confirm="${id}">تأكيد إنه اتاكل فعلًا</button>`:''}<button data-remove="${id}">حذف السجل ده</button></article>`;}).join(''):'<p>مفيش أكل متسجل النهارده.</p>'}${this.app.save.foodExperience?.lastUndo?'<button id="food-restore">استرجاع آخر حذف</button>':''}<p id="diary-error" role="status"></p><button id="diary-save">حفظ ورجوع</button>`,el=>{
   for(const button of el.querySelectorAll('[data-remove]'))button.onclick=()=>{undoFood(this.app.save,button.dataset.remove);this.app.saveNow();this.diary();this.scene()?.refreshHistory?.();};
   for(const button of el.querySelectorAll('[data-confirm]'))button.onclick=()=>{try{confirmFood(this.app.save,button.dataset.confirm);this.app.saveNow();this.diary();this.scene()?.refreshHistory?.();}catch{this.app.toast('الأكل ده مستبعد من اختيارات الأهل.');}};
   el.querySelector('#food-restore')?.addEventListener('click',()=>{restoreFood(this.app.save);this.app.saveNow();this.diary();this.scene()?.refreshHistory?.();});
   el.querySelector('#diary-save').onclick=()=>{
    const changes=[];
    for(const row of el.querySelectorAll('[data-entry]')){const id=row.dataset.entry,e=this.app.save.diaryEntries.find(e=>e.id===id),foodId=row.querySelector('[data-entry-food]').value,time=row.querySelector('[data-time]').value,date=new Date(time),timestamp=time===inputTime(e.timestamp)?e.timestamp:Number.isFinite(date.getTime())?date.toISOString():'',note=row.querySelector('[data-note]').value;if(!time||!Number.isFinite(Date.parse(timestamp))||(foodId!==e.foodId&&!allowedFood(this.app.save,foodId))){el.querySelector('#diary-error').textContent='راجع التاريخ والأكل؛ الاختيار الجديد لازم يكون مسموح من الأهل.';return;}changes.push({id,foodId,timestamp,note});}
    for(const change of changes)editFood(this.app.save,change.id,change);this.app.saveNow();this.app.closeModal();this.app.refreshHUD();
   };
  },true);
 }
 undoLast(){const entry=todayEntries(this.app.save).filter(e=>e.confirmed).at(-1);if(!entry){this.app.toast('مفيش سجل مؤكد للتراجع عنه النهارده.');return;}this.parentGate(()=>{undoFood(this.app.save,entry.id);this.app.saveNow();this.app.closeModal();this.app.refreshHUD();this.scene()?.refreshHistory?.();this.app.toast('اتشال آخر سجل، والقدرات اتحسبت تاني.');});}
 powerDialog(group){const earned=powers(this.app.save).groups.includes(group);this.app.modal(powerNames[group],`${this.icon(group)}<p>${earned?'يوسف اكتشف القدرة الخيالية دي النهارده!':'قدرة خيالية مرتبطة بنوع أكل مسجل.'}</p><small>اللعب متاح من غير تسجيل أكل.</small>`,null);}
}

