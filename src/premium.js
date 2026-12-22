import {PetSounds} from './pet-sounds.js';
import {birdDailyState,activeBirdSource} from './bird-mood.js';
import {createPWA,APP_VERSION} from './pwa.js';
import {MobileBetaUI} from './mobile-beta-ui.js';
import Phaser from 'phaser';
import './style.css';
import './premium.css';
import {initial,load,persist,reconcile,powers} from './domain.js';
import {PremiumBoot,PremiumHome,PremiumHeroRoom} from './premium-scenes.js';
import {LocalVoice} from './voice-lines.js';
import {RefinedFoodInterface} from './refined-food-ui.js';
import {RefinedFoodStation as FoodStation} from './refined-food-station.js';
import {RefinedTummyWorld as TummyWorld} from './refined-tummy-world.js';
import './gameplay.css';
import './adventure.css';
import {StoryAdventureInterface as AdventureInterface} from './story-adventure-ui.js';
import './adventure-story.css';
import './touch-ui.css';
import {boundedTarget} from './ui-layout.js';
import {NightPortal} from './adventure-scenes.js';
import {StoryDinosaurIsland as DinosaurIsland,StoryIslandReward as IslandReward} from './story-adventure-scenes.js';
import {syncAdventure,eggProgress} from './adventure-domain.js';

const pwa=createPWA();
let betaUI;
let save,saveAllowed=true;
try{save=load();}catch{save=initial();saveAllowed=false;}
const base=import.meta.env.BASE_URL;
const asset=name=>`${base}assets/${name}`;
const art=name=>asset(`overhaul/${name}.png`);
const image=(name,alt='')=>`<img src="${art(name)}" alt="${alt}" draggable="false">`;
const root=document.getElementById('game');
root.innerHTML='<div id="shell" class="premium"><div id="stage"></div><div id="hud"></div><div id="scene-loading" hidden role="status"><img alt="" src="'+asset('pwa/icon-192.png')+'"><span>لحظة سحرية…</span></div><div id="loading" role="status"><img class="launch-art" alt="" src="'+asset('pwa/splash.svg')+'"><strong>سوبر يوسف</strong><span>بنجهّز عالمك…</span><progress max="1" value="0"></progress></div></div>';
const shell=document.getElementById('shell'),hud=document.getElementById('hud'),overlay=document.getElementById('overlay');
shell.dataset.character=new URLSearchParams(location.search).get('character')==='rig'?'rig':'frames';
// CSS url() variables resolve relative to the built stylesheet, not this module.
// Resolve against the document so the frame works in dist/ and nested static hosts.
const panelURL=new URL(art('dialog'),document.baseURI).href;
shell.style.setProperty('--food-button',`url("${new URL(asset('gameplay/ui/button.webp'),document.baseURI).href}")`);
shell.style.setProperty('--game-panel',`url("${panelURL}")`);overlay.style.setProperty('--game-panel',`url("${panelURL}")`);
let screen='Home',priorFocus=null,noticeTimer,transitionPromise=null,modalOnClose=null,foodUI,adventureUI;
let birdCache=null;
function saveNow(){birdCache=null;if(!saveAllowed)return false;try{persist(save);return true;}catch{toast('الحفظ مش متاح دلوقتي.');return false;}}
function toast(text){const node=document.getElementById('notice');node.textContent=text;node.style.display='block';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>node.style.display='none',2600);}
function effect(name){if(!save.settings.audio||game?.scene.getScene('TummyWorld')?.pet?.voice.enabled)return;const map={tap:'button',celebrate:'reward',chirp:'happy',rest:'tired',jump:'wing',boing:'wing',eat:'chew',chew:'chew',swallow:'swallow',water:'splash',wardrobe:'wardrobe',lamp:'lamp',transition:'transition'};uiSounds.play(map[name]||'button');}
const uiSounds=new PetSounds(()=>save.settings);document.addEventListener('pointerdown',e=>{if(!save.settings.audio||game?.scene.getScene('TummyWorld')?.pet?.voice.enabled)return;uiSounds.prime();if(e.target.closest('button')&&!e.target.closest('#pet-body-touch,[data-world-object],#pet-mic'))uiSounds.play('button');},true);document.addEventListener('visibilitychange',()=>{if(document.hidden)uiSounds.stopAll();});
const voice=new LocalVoice(()=>save.settings,asset);
let lastBirdLine='',lastBirdLineAt=0;
function birdState(){const now=new Date(),source=activeBirdSource(save,now),tick=Math.floor(now.getTime()/250);if(!birdCache||birdCache.tick!==tick||birdCache.source!==source)birdCache={tick,source,value:birdDailyState(save,{source,now})};return birdCache.value;}
function birdVoice(key){const now=performance.now(),gap=key==='birdLow'?45000:4000;if(lastBirdLine===key&&now-lastBirdLineAt<gap)return;lastBirdLine=key;lastBirdLineAt=now;voice.play(key);}

function emit(name,value){game.events.emit(name,value);}
function closeModal(){if(overlay.hidden)return;const done=modalOnClose,focusId=priorFocus?.id;modalOnClose=null;overlay.hidden=true;overlay.replaceChildren();shell.dataset.modal='false';emit('modal',false);const active=game.scene.getScene(screen);if(active?.input)active.input.enabled=true;if(foodUI)foodUI.parentSession=false;done?.();renderHUD();hud.inert=true;setTimeout(()=>{if(overlay.hidden&&!transitionPromise){hud.inert=false;if(focusId)document.getElementById(focusId)?.focus();}},160);if(screen==='TummyWorld')active?.arrival?.();}
function modal(title,body,setup,parent=false,onClose){
 const replacing=!overlay.hidden;modalOnClose=onClose;if(!replacing)priorFocus=document.activeElement;hud.inert=true;shell.dataset.modal='true';foodUI?.scene()?.cancelDrag?.();if(foodUI)foodUI.activePointer=null;
 overlay.innerHTML=`<article class="${parent?'parent-panel':'storybook'}" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><header class="dialog-topbar"><button class="art-button close-art" aria-label="إغلاق" data-close>${image('icon-close')}</button><h1 id="dialog-title">${title}</h1></header><div class="dialog-interior">${body}</div><footer class="dialog-footer"></footer></article>`;
 overlay.hidden=false;emit('modal',true);const active=game.scene.getScene(screen);if(active?.input)active.input.enabled=false;overlay.querySelector('[data-close]').onclick=closeModal;setup?.(overlay);
 const footer=overlay.querySelector('.dialog-footer');for(const id of ['confirm-real-foods','parent-review-done','parent-continue','settings-done','food-settings-save','diary-save','portal-settings-save','story-continue','inventory-done','beta-done','restore-confirm','restore-previous-confirm']){const node=overlay.querySelector('#'+id);if(node)footer.append(node);}for(const node of overlay.querySelectorAll('[data-modal-footer]'))footer.append(node);footer.hidden=!footer.childElementCount;overlay.querySelector('button,input')?.focus();
}

overlay.addEventListener('click',event=>{if(event.target===overlay)closeModal();});
overlay.addEventListener('keydown',event=>{
 if(event.key==='Escape')closeModal();
 if(event.key==='Tab'){
  const elements=[...overlay.querySelectorAll('button,input,select,textarea,summary,[tabindex="0"]')].filter(n=>!n.disabled&&n.getClientRects().length),first=elements[0],last=elements.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 }
});
function preview(){return navigate('Portal');}

function inventory(){
 effect('tap');modal('كنوز يوسف',`${image('chest','صندوق الكنوز')}<p>${save.inventory.length?'كنوزك محفوظة معاك.':'أول كنز لسه جاي في الحكاية!'}</p><small>تذكارات مغامراتك بتفضل معاك.</small><button class="art-button dialog-play" id="inventory-done" aria-label="نرجع نلعب">${image('icon-back')}<span>نرجع</span></button>`,el=>el.querySelector('#inventory-done').onclick=closeModal);
}
function wardrobe(){
 modal('وقفة البطل',`<div class="pose-options"><button class="pose-card" data-pose="idle" aria-pressed="${!save.equippedItems.includes('pose-cheer')}">${image('hero-full','يوسف جاهز للّعب')}<span>جاهز</span></button><button class="pose-card" data-pose="cheer" aria-pressed="${save.equippedItems.includes('pose-cheer')}">${image('head-cheer','يوسف مبتسم')}<span>فرحان</span></button></div>`,el=>el.querySelectorAll('[data-pose]').forEach(button=>button.onclick=()=>{save.equippedItems=save.equippedItems.filter(x=>x!=='pose-cheer');if(button.dataset.pose==='cheer')save.equippedItems.push('pose-cheer');saveNow();closeModal();emit('pose:change');}));
}
function settings(){
 modal('إعدادات الأهل',`<p>الصوت والحركة على الجهاز ده.</p><label><input type="checkbox" id="audio-option" ${save.settings.audio?'checked':''}> أصوات اللعب</label><label><input type="checkbox" id="motion-option" ${save.settings.reducedMotion?'checked':''}> تقليل الحركة</label><p class="parent-note">الصوت المصري متاح محليًا. كل الحفظ على الجهاز، من غير رفع بيانات.</p><p class="beta-version" dir="ltr">Super Youssef · ${APP_VERSION}</p><button id="device-parent-open">التثبيت والنسخة الاحتياطية — للأهل</button><button id="settings-done">حفظ ورجوع</button>`,el=>{
  el.querySelector('#device-parent-open').onclick=()=>betaUI.open();
  el.querySelector('#settings-done').onclick=()=>{app.setAudio(el.querySelector('#audio-option').checked);save.settings.reducedMotion=el.querySelector('#motion-option').checked;game.sound.mute=!save.settings.audio;saveNow();closeModal();renderHUD();emit('preferences:change');};
 },true);
}
function navigate(next){
 if(screen===next&&!transitionPromise)return Promise.resolve();
 if(transitionPromise)return transitionPromise.then(()=>navigate(next));
 effect('transition');hud.inert=true;shell.dataset.transition='leaving';
 const promise=new Promise(resolve=>{
  const switchScene=()=>{
   game.events.once('scene:ready',()=>{hud.inert=!overlay.hidden;shell.dataset.transition='entering';resolve();setTimeout(()=>delete shell.dataset.transition,save.settings.reducedMotion?0:180);});
   game.scene.stop(screen);screen=next;document.getElementById('scene-loading').hidden=false;renderHUD();game.scene.start(screen);
  };
  const camera=game.scene.getScene(screen).cameras.main;
  if(save.settings.reducedMotion)queueMicrotask(switchScene);else{camera.once('camerafadeoutcomplete',()=>queueMicrotask(switchScene));camera.fadeOut(120,13,28,56);}
 });
 transitionPromise=promise;promise.finally(()=>{if(transitionPromise===promise)transitionPromise=null;});return promise;
}
function positionTarget(id,rect){const node=document.getElementById(id);if(!node)return;const r=boundedTarget(rect,shell.clientWidth,shell.clientHeight);Object.assign(node.style,{left:`${Math.round(r.x)}px`,top:`${Math.round(r.y)}px`,width:`${r.width}px`,height:`${r.height}px`});}

function geometry(layout){shell.dataset.heroBounds=JSON.stringify(layout.hero);shell.dataset.tummy=JSON.stringify(layout.tummy);}
function renderHUD(){
 hud.inert=!overlay.hidden||!!transitionPromise;
 if(!save.settings.audio||!save.settings.voice)voice.stop();
 if(['FoodStation','TummyWorld'].includes(screen)){foodUI.render(screen);return;}
 if(['Portal','DinosaurIsland','Reward'].includes(screen)){adventureUI.render(screen);return;}
 const room=screen==='HeroRoom',p=powers(save);shell.dataset.screen=screen;shell.dataset.motion=save.settings.reducedMotion?'reduced':'full';
 hud.innerHTML=`<header class="pet-header"><div class="pet-brand" lang="en" dir="ltr"><small>SUPER</small><strong>YOUSSEF</strong></div><div class="pet-tools"><button class="art-button" id="sound-toggle" aria-label="${save.settings.audio?'كتم الصوت':'تشغيل الصوت'}" aria-pressed="${!save.settings.audio}">${image(save.settings.audio?'icon-sound':'icon-muted')}</button><button class="art-button" id="settings-open" aria-label="إعدادات الأهل">${image('icon-settings')}</button></div></header>
 <h1 class="pet-greeting">${room?'غرفة البطل':'أهلًا يا يوسف!'}</h1>
 <button id="nav-fridge" class="art-button fridge-entry ${room?'in-room':''}" aria-label="أكل اليوم — التلاجة">${foodUI.icon('fridge')}<span>أكل اليوم</span></button>
 ${!room?`<button id="adventure-preview" class="adventure-token" aria-label="نظرة على جزيرة الديناصورات"><img class="island-art" src="${asset('jungle.webp')}" alt="">${image('map-frame')}<span>حكايتنا</span></button><div class="discovery-medallion" role="progressbar" aria-label="اكتشافات النهارده" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${p.groups.length}">${image('icon-shield')}<span>${p.groups.length}<small>/6</small></span></div>`:''}
 <div id="hero-touch-plane"><button class="world-target hero-target" id="hero-tap" aria-label="العب مع يوسف والعصفور: المس الوجه أو البطن أو الإيدين"></button></div>
 ${room?'<button id="room-portal" class="room-portal art-button" aria-label="بوابة المغامرة"><img alt="" src="'+asset('adventure/portal.webp')+'"><span>المغامرة</span></button><button id="room-egg" class="world-target" hidden aria-label="بيضة الديناصور وصاحبي الصغير"></button>':''}
 ${room?['train','car','chest','bed','lamp','nest'].map(key=>`<button class="world-target object-target" id="object-${key}" aria-label="${{train:'العب بالقطار',car:'العب بالعربية',chest:'افتح صندوق الكنوز',bed:'وقت الراحة',lamp:'غيّر إضاءة الغرفة',nest:'مكان راحة العصفور'}[key]}"></button>`).join('')+'<button class="world-target star-target" id="room-star" hidden aria-label="المس نجمة اللعب"></button>':''}
 <p id="interaction-hint" class="pet-hint" aria-live="polite">${room?'المس ألعابك ونلعب سوا':'المس يوسف أو العصفور'}</p>
 <nav class="pet-dock" aria-label="تنقل اللعبة"><button class="art-button dock-art" id="${room?'nav-home':'nav-room'}" aria-label="${room?'الرئيسية':'غرفتي'}">${image('icon-home')}<span>${room?'الرئيسية':'غرفتي'}</span></button><button class="art-button dock-art main-play" id="play-together" aria-label="نلعب سوا">${image('icon-play')}<span>نلعب</span></button><button class="art-button dock-art" id="wardrobe-open" aria-label="وقفة البطل">${image('icon-wardrobe')}<span>ملابسي</span></button><button class="art-button dock-art" id="inventory-open" aria-label="كنوزي">${image('icon-chest')}<span>كنوزي</span></button></nav>`;
 const bind=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn;};
 bind('nav-home',()=>navigate('Home'));bind('nav-room',()=>navigate('HeroRoom'));
 bind('nav-fridge',()=>navigate('FoodStation'));
 bind('hero-tap',e=>{const scene=game.scene.getScene(screen),c=scene?.rig?.composition||scene?.layoutData;if(!e.detail||!c){emit('hero:tap');return;}const box=shell.getBoundingClientRect(),x=(e.clientX-box.left-c.left)/c.scale,y=(e.clientY-box.top-c.top)/c.scale;emit(y<460?'hero:face':y>610&&y<910&&x>390&&x<690?'bird:tap':x<350&&y>470&&y<1150?'hero:wave':x>700&&y>470&&y<1150?'hero:dance':'hero:tap');});bind('face-tap',()=>emit('hero:face'));bind('bird-tap',()=>emit('bird:tap'));
 bind('arm-left-tap',()=>emit('hero:wave'));bind('arm-right-tap',()=>emit('hero:dance'));
 bind('room-portal',preview);bind('room-egg',()=>adventureUI.eggDialog());bind('adventure-preview',preview);bind('settings-open',settings);bind('inventory-open',inventory);bind('wardrobe-open',wardrobe);
 bind('sound-toggle',()=>{app.setAudio(!save.settings.audio);saveNow();renderHUD();effect('tap');});
 bind('play-together',async()=>{if(!room)await navigate('HeroRoom');emit('room:play');});bind('room-star',()=>emit('room:star'));
 for(const key of ['train','car','chest','bed','nest'])bind(`object-${key}`,()=>emit(`room:${key}`));
 bind('object-lamp',()=>{save.roomLayout.night=!save.roomLayout.night;saveNow();emit('lamp:change');effect('tap');});
 emit('hud:ready');
}
const app={get save(){return save;},adoptRestoredSave(value){save=value;saveAllowed=true;birdCache=null;},asset,effect,voice,birdState,birdVoice,saveNow,inventory,positionTarget,geometry,navigate,modal,closeModal,toast,preview,refreshHUD:renderHUD,getScene(key){return game.scene.getScene(key);},sceneReady(key){document.getElementById('scene-loading').hidden=true;if(!overlay.hidden){const scene=game.scene.getScene(key);if(scene.input)scene.input.enabled=false;scene.setPaused?.(true);}emit('scene:ready',key);},poseGeometry(value){shell.dataset.rig=JSON.stringify(value);},hint(text){const node=document.getElementById('interaction-hint');if(node)node.textContent=text;},emitState(key,state){shell.dataset[`${key}State`]=state;},get screen(){return screen;}};
foodUI=new RefinedFoodInterface(app,hud,shell,image);app.food=foodUI;betaUI=new MobileBetaUI(app,pwa);
adventureUI=new AdventureInterface(app,hud,shell,image);
app.stopEffects=()=>uiSounds.stopAll();
app.setAudio=enabled=>{save.settings.audio=enabled;game.sound.mute=!enabled;if(!enabled){uiSounds.stopAll();game.scene.getScene(screen)?.pet?.sounds.stopAll();voice.stop();game.scene.getScene(screen)?.pet?.voice.stop();}saveNow();};
const game=new Phaser.Game({type:Phaser.AUTO,parent:'stage',backgroundColor:'#213b63',scale:{mode:Phaser.Scale.RESIZE,width:shell.clientWidth,height:shell.clientHeight},resolution:1,loader:{maxParallelDownloads:4},render:{antialias:true,powerPreference:'low-power'},fps:{target:60,min:20},physics:{default:'arcade',arcade:{gravity:{y:0},debug:false}},scene:[PremiumBoot,PremiumHome,PremiumHeroRoom,FoodStation,TummyWorld,NightPortal,DinosaurIsland,IslandReward],callbacks:{postBoot:()=>game.sound.mute=!save.settings.audio}});
game.registry.set('app',app);
if(import.meta.env.DEV)window.__youssefRigReview={pose(action,progress=.5){const rig=game.scene.getScene(screen)?.rig;if(rig){rig.reviewOverride={action,progress};rig.pose=null;}},release(){const rig=game.scene.getScene(screen)?.rig;if(rig){rig.reviewOverride=null;rig.action='idle';rig.pose=null;}}};
game.events.once('world:ready',()=>{document.getElementById('loading').remove();renderHUD();document.documentElement.dataset.startup='ready';setTimeout(()=>pwa.start(),1200);if(!saveAllowed)toast('الحفظ السابق محفوظ بدون تغيير، لكنه محتاج مراجعة.');});
shell.addEventListener('pointermove',event=>{const r=shell.getBoundingClientRect();emit('gaze',{x:event.clientX-r.left,y:event.clientY-r.top});});
shell.addEventListener('pointerdown',event=>{const r=shell.getBoundingClientRect();emit('gaze',{x:event.clientX-r.left,y:event.clientY-r.top});});
document.addEventListener('visibilitychange',()=>{if(document.hidden){game.scene.pause(screen);game.sound.stopAll();voice.stop();}else{reconcile(save);game.scene.resume(screen);renderHUD();}});
window.addEventListener('pagehide',saveNow);
const dayTimer=setInterval(()=>{const newlyUnlocked=syncAdventure(save);if(newlyUnlocked){saveNow();if(screen==='Portal')renderHUD();}const priorDay=save.currentDay;reconcile(save);if(priorDay!==save.currentDay){saveNow();renderHUD();const active=game.scene.getScene(screen);active.refreshHistory?.();}},1000);
if(import.meta.hot)import.meta.hot.dispose(()=>{clearInterval(dayTimer);game.destroy(true);});

function syncVisualViewport(){const v=window.visualViewport;document.documentElement.style.setProperty('--visual-h',`${v?.height||innerHeight}px`);document.documentElement.style.setProperty('--visual-top',`${v?.offsetTop||0}px`);}syncVisualViewport();window.visualViewport?.addEventListener('resize',syncVisualViewport);window.visualViewport?.addEventListener('scroll',syncVisualViewport);overlay.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea'))requestAnimationFrame(()=>e.target.scrollIntoView({block:'nearest'}));});

let resizeFrame;const shellObserver=new ResizeObserver(()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{const w=shell.clientWidth,h=shell.clientHeight;if(w>0&&h>0&&(game.scale.width!==w||game.scale.height!==h))game.scale.setParentSize(w,h);});});shellObserver.observe(shell);if(import.meta.hot)import.meta.hot.dispose(()=>{shellObserver.disconnect();cancelAnimationFrame(resizeFrame);});

if(import.meta.env.DEV)window.__petQA=()=>game.scene.getScene(screen);
