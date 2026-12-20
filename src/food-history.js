import {dayKey,powers} from './domain.js';
import {allowedFood,todayEntries,undoFood,restoreFood,editFood} from './food-domain.js';
import {selectBirdSource,birdDailyState} from './bird-mood.js';

export function recordedToday(save,now=new Date()){
 return todayEntries(save,now).filter(e=>e.confirmed).slice().sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp));
}
function actualToday(save,id,now){const entry=recordedToday(save,now).find(e=>e.id===id);if(!entry)throw Error('السجل اتغيّر أو اليوم اتبدّل. راجع قائمة النهارده.');return entry;}
export function recalculateFoodHistory(save,{changedId,now=new Date()}={}){
 const experience=save.foodExperience||={},day=dayKey(now,save.settings.timezone),actual=recordedToday(save,now),valid=new Set(actual.map(e=>e.id)),daily=powers(save,day);
 experience.confirmedArrivalIds=(experience.confirmedArrivalIds||[]).filter(id=>valid.has(id)&&id!==changedId);
 experience.pendingDiscoveryGroups=(experience.pendingDiscoveryGroups||[]).filter(group=>daily.groups.includes(group));
 if(experience.pendingCelebrationDay===day&&!daily.celebrate)delete experience.pendingCelebrationDay;
 if(experience.lastEntryId===changedId)experience.arrivalSeen=changedId;
 save.foodExperience=experience;selectBirdSource(save,'recorded',now);
 return {powers:daily,bird:birdDailyState(save,{source:'recorded',now})};
}
export function deleteTodayRecord(save,id,now=new Date()){
 actualToday(save,id,now);const removed=undoFood(save,id);recalculateFoodHistory(save,{changedId:id,now});return removed;
}
export function correctTodayRecord(save,id,changes,now=new Date()){
 const entry=actualToday(save,id,now),foodId=changes.foodId??entry.foodId;
 if(foodId!==entry.foodId&&!allowedFood(save,foodId))throw Error('الأكلة الجديدة مستبعدة من اختيارات الأهل.');
 editFood(save,id,{foodId,timestamp:changes.timestamp??entry.timestamp,note:changes.note??entry.note});
 recalculateFoodHistory(save,{changedId:id,now});return entry;
}
export function undoRecordedDeletion(save,now=new Date()){
 if(!save.foodExperience?.lastUndo?.confirmed)return false;
 const id=save.foodExperience.lastUndo.id;if(!restoreFood(save))return false;
 recalculateFoodHistory(save,{changedId:id,now});return true;
}
