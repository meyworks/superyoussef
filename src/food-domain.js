import {foodGroups} from './food-nutrition.js';
import {selectBirdSource,birdDailyState,activeBirdSource} from './bird-mood.js';
import {groups,dayKey,powers,addEntry,portalAvailable} from './domain.js';
export const powerNames={fruit:'سحر الفاكهة',vegetables:'الدرع الأخضر',protein:'قوة البطل',grains:'طاقة اللعب',dairy:'قوة العظام',water:'انتعاش المياه'};
export const categoryNames={fruit:'فاكهة',vegetables:'خضار',protein:'بروتين',grains:'نشويات',dairy:'ألبان',mixed:'أكل البيت',treat:'حلويات وأكلات',water:'مياه',drink:'مشروبات'};
const forbidden=new Set(['fava','fava-beans','fava_beans','falafel','taameya']);
const clockFormats=new Map();
export function allowedFood(save,id){const f=save.catalog.find(x=>x.id===id),excluded=Array.isArray(save.settings.foodExclusions)?save.settings.foodExclusions:[];return !!f&&f.enabled&&!forbidden.has(id)&&!excluded.includes(id);}
export function availableFoods(save,category){return save.catalog.filter(f=>allowedFood(save,f.id)&&(!category||f.category===category));}
export function todayEntries(save,now=new Date()){const day=dayKey(now,save.settings.timezone);return save.diaryEntries.filter(e=>e.date===day);}
export function beginFood(save,id,now=new Date()){if(!allowedFood(save,id))throw Error('Food excluded');return addEntry(save,id,now,false);}
export function confirmFood(save,id){const e=save.diaryEntries.find(e=>e.id===id);if(!e||!allowedFood(save,e.foodId))throw Error('Food unavailable');e.confirmed=true;selectBirdSource(save,'recorded',new Date(e.timestamp));return e;}
export function undoFood(save,id){const i=save.diaryEntries.findIndex(e=>e.id===id);if(i<0)return null;const[e]=save.diaryEntries.splice(i,1);save.foodExperience={...save.foodExperience,lastUndo:e,lastUndoIndex:i};selectBirdSource(save,'recorded');return e;}
export function restoreFood(save){const e=save.foodExperience?.lastUndo;if(!e||save.diaryEntries.some(x=>x.id===e.id))return false;const index=save.foodExperience.lastUndoIndex;save.diaryEntries.splice(Number.isInteger(index)&&index>=0?Math.min(index,save.diaryEntries.length):save.diaryEntries.length,0,e);save.foodExperience.lastUndo=null;delete save.foodExperience.lastUndoIndex;selectBirdSource(save,'recorded');return true;}
export function editFood(save,id,{foodId,timestamp,note}){const e=save.diaryEntries.find(e=>e.id===id),date=new Date(timestamp);if(!e||!Number.isFinite(date.getTime())||!save.catalog.some(f=>f.id===foodId)||(foodId!==e.foodId&&!allowedFood(save,foodId)))throw Error('Invalid food correction');e.foodId=foodId;e.timestamp=date.toISOString();e.date=dayKey(date,save.settings.timezone);e.note=String(note||'').slice(0,250);selectBirdSource(save,'recorded');return e;}
export function newPowersForEntry(save,entry){if(!entry?.confirmed)return[];const previous=powers({...save,diaryEntries:save.diaryEntries.filter(e=>e.id!==entry.id)},entry.date);const own=foodGroups(save.catalog.find(f=>f.id===entry.foodId));return own.filter(g=>groups.includes(g)&&!previous.groups.includes(g));}
export function digestionFraction(save,entry,now=new Date()){const minutes=Math.max(5,Math.min(180,Number(save.settings.fadeMinutes)||60));return Math.max(0,Math.min(1,(now.getTime()-Date.parse(entry.timestamp))/(minutes*60000)));}
export function visibleFoods(save,now=new Date()){return todayEntries(save,now).filter(e=>e.confirmed&&digestionFraction(save,e,now)<1);}
export function manualUnlocked(save,now=new Date()){return save.foodExperience?.manualDay===dayKey(now,save.settings.timezone);}
export function adventureAccess(save,now=new Date()){return portalAvailable(save,now,manualUnlocked(save,now));}
export function unlockAdventure(save,now=new Date()){save.foodExperience={...save.foodExperience,manualDay:dayKey(now,save.settings.timezone)};}
export function birdMood(save,activity={},now=new Date()){
 const zone=save.settings.timezone||'';if(!clockFormats.has(zone))clockFormats.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone||undefined,hour:'2-digit',minute:'2-digit',hour12:false}));const clock=clockFormats.get(zone).format(now);
 if(clock>=save.settings.bedtime||clock<'06:00')return'sleepy';
 return birdDailyState(save,{source:activeBirdSource(save,now),now}).state;
}
export function setMixedTags(save,id,tags){const f=save.catalog.find(f=>f.id===id);if(!f||f.category!=='mixed')throw Error('Only parent-reviewed mixed dishes');f.tags=[...new Set(tags)].filter(t=>groups.includes(t));f.safetyReview=false;}
