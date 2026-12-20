import {addEntry,powers,dayKey} from './domain.js';
import {allowedFood,todayEntries} from './food-domain.js';
import {selectBirdSource} from './bird-mood.js';
import {deleteTodayRecord,undoRecordedDeletion} from './food-history.js';

// A gesture token prevents retried completion callbacks creating duplicate records.
// Separate deliberate feeds of the same food always receive separate IDs.
export function recordConsumedFood(save,foodId,{actionId,now=new Date()}={}){
 if(!allowedFood(save,foodId))throw Error('الأكلة مش متاحة في اختيارات الأهل.');
 if(!actionId)throw Error('Missing feeding gesture');
 const existing=save.diaryEntries.find(e=>e.feedingActionId===actionId);
 if(existing)return existing;
 const before=powers(save,dayKey(now,save.settings.timezone)),entry=addEntry(save,foodId,now,true);entry.feedingActionId=actionId;
 const experience=save.foodExperience||={},after=powers(save,entry.date);
 experience.confirmedArrivalIds=[...new Set([...(experience.confirmedArrivalIds||[]),entry.id])];
 experience.pendingDiscoveryGroups=[...new Set([...(experience.pendingDiscoveryGroups||[]),...after.groups.filter(g=>!before.groups.includes(g))])];
 if(after.celebrate&&!before.celebrate)experience.pendingCelebrationDay=entry.date;
 experience.lastEntryId=entry.id;save.foodExperience=experience;selectBirdSource(save,'recorded',now);return entry;
}
export function roomFoods(save,now=new Date()){
 return todayEntries(save,now).filter(e=>e.confirmed).map(e=>({...e,kind:'recorded'})).sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp));
}
export function deleteRoomFood(save,id,now=new Date()){
 const entry=deleteTodayRecord(save,id,now);save.foodExperience.roomUndo={id:entry.id,expiresAt:now.getTime()+12000};return entry;
}
export function undoRoomFood(save,now=new Date()){
 const undo=save.foodExperience?.roomUndo;
 if(!undo||undo.expiresAt<now.getTime()||save.foodExperience.lastUndo?.id!==undo.id)return false;
 if(!undoRecordedDeletion(save,now))return false;delete save.foodExperience.roomUndo;return true;
}
export function canUndoRoomFood(save,now=new Date()){
 const e=save.foodExperience;return !!(e?.roomUndo&&e.roomUndo.expiresAt>=now.getTime()&&e.lastUndo?.id===e.roomUndo.id);
}
export function commitFoodChange(app,action){
 const before={diaryEntries:structuredClone(app.save.diaryEntries),foodExperience:app.save.foodExperience?structuredClone(app.save.foodExperience):undefined};
 try{const result=action(app.save);if(!app.saveNow())throw Error('الحفظ مش متاح دلوقتي. جرّب تاني.');return result;}
 catch(error){Object.assign(app.save,before);app.saveNow();throw error;}
}
