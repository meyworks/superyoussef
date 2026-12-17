import {selectBirdSource} from './bird-mood.js';
import {localId} from './ids.js';
import {dayKey,powers} from './domain.js';
import {allowedFood,beginFood,confirmFood,todayEntries,digestionFraction} from './food-domain.js';
export function playFeeds(save,now=new Date()){
 const today=dayKey(now,save.settings.timezone);
 return (Array.isArray(save.foodExperience?.playEntries)?save.foodExperience.playEntries:[]).filter(e=>e.date===today);
}
export function recordPlayFeed(save,foodId,now=new Date()){
 if(!allowedFood(save,foodId))throw Error('Food excluded');
 const experience=save.foodExperience||={},entry={id:`play-${localId()}`,foodId,timestamp:now.toISOString(),date:dayKey(now,save.settings.timezone),kind:'play',confirmedEntryId:null};
 experience.playEntries=[...(Array.isArray(experience.playEntries)?experience.playEntries:[]),entry];experience.lastPlayId=entry.id;save.foodExperience=experience;selectBirdSource(save,'play',now);return entry;
}
export function reviewCandidates(save,now=new Date()){
 const linked=new Set(save.diaryEntries.map(e=>e.id));
 const ids=new Set(playFeeds(save,now).filter(e=>!e.confirmedEntryId||!linked.has(e.confirmedEntryId)).map(e=>e.foodId));
 for(const e of todayEntries(save,now).filter(e=>!e.confirmed))ids.add(e.foodId);
 return [...ids].filter(id=>allowedFood(save,id)).map(id=>save.catalog.find(f=>f.id===id));
}
// Explicit parent action only. Fictional feeds never enter diaryEntries.
export function confirmRealFoods(save,foodIds,now=new Date()){
 const records=[],day=dayKey(now,save.settings.timezone),before=powers(save,day);
 for(const foodId of new Set(foodIds)){
  if(!allowedFood(save,foodId))continue;
  const candidates=playFeeds(save,now).filter(p=>p.foodId===foodId&&!save.diaryEntries.some(e=>e.id===p.confirmedEntryId));
  const pending=todayEntries(save,now).find(e=>e.foodId===foodId&&!e.confirmed);
  // A repeated confirmation of the same play cannot create another real log.
  if(!candidates.length&&!pending&&playFeeds(save,now).some(p=>p.foodId===foodId&&save.diaryEntries.some(e=>e.id===p.confirmedEntryId)))continue;
  const entry=pending||beginFood(save,foodId,now);confirmFood(save,entry.id);records.push(entry);
  for(const play of candidates)play.confirmedEntryId=entry.id;
 }
 if(records.length){const experience=save.foodExperience||={},after=powers(save,day);experience.confirmedArrivalIds=[...new Set([...(experience.confirmedArrivalIds||[]),...records.map(e=>e.id)])];experience.pendingDiscoveryGroups=[...new Set([...(experience.pendingDiscoveryGroups||[]),...after.groups.filter(g=>!before.groups.includes(g))])];if(after.celebrate&&!before.celebrate)experience.pendingCelebrationDay=day;experience.lastEntryId=records.at(-1).id;save.foodExperience=experience;}
 return records;
}
export function tummyObjects(save,now=new Date()){
 const real=todayEntries(save,now).filter(e=>e.confirmed),realIds=new Set(real.map(e=>e.id));
 return [...real.map(e=>({...e,kind:'recorded'})),...playFeeds(save,now).filter(e=>!realIds.has(e.confirmedEntryId)).map(e=>({...e,kind:'play'}))]
  .filter(e=>digestionFraction(save,e,now)<1).sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp));
}
