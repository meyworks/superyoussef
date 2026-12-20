import {dayKey} from './domain.js';
import {foodGroups,isTreatOrSoftDrink} from './food-nutrition.js';
export const BIRD_STATES=Object.freeze({NEUTRAL:'neutral',LOW:'low-energy',RECOVERING:'recovering',HAPPY:'happy',SUPER:'super'});
export const RECOVERY_MS=12000;
export const foodEffects=Object.freeze({
 fruit:{kind:'magic',tint:0xffb2e8,voice:'birdFruit',sound:'chirp',icon:'fruit'},
 vegetables:{kind:'shield',tint:0xa6f4a4,voice:'birdVegetables',sound:'tap',icon:'vegetables'},
 protein:{kind:'strength',tint:0xffc177,voice:'birdProtein',sound:'boing',icon:'protein'},
 grains:{kind:'energy',tint:0xffe795,voice:'birdGrains',sound:'train-sound',icon:'grains'},
 dairy:{kind:'glimmer',tint:0xdbd8ff,voice:'birdDairy',sound:'chirp',icon:'dairy'},
 water:{kind:'hydration',tint:0x8beaff,voice:'birdWater',sound:'rest',icon:'water'},
});
export function selectBirdSource(save,source,now=new Date()){
 const experience=save.foodExperience||={};experience.birdSource=source==='play'?'play':'recorded';experience.birdSourceDay=dayKey(now,save.settings.timezone);
}
export function activeBirdSource(save,now=new Date()){
 // Legacy pretend records stay in backups, but normal gameplay now uses actual records.
 return 'recorded';
}
export function foodFeeling(food){return foodGroups(food).length?'happy':food?.category==='treat'||food?.category==='drink'?'unenthusiastic':'curious';}
export function birdDailyState(save,{source='recorded',now=new Date()}={}){
 const day=dayKey(now,save.settings.timezone),entries=(source==='play'?(save.foodExperience?.playEntries||[]):save.diaryEntries.filter(e=>e.confirmed)).filter(e=>e.date===day);
 const foods=new Map(save.catalog.map(f=>[f.id,f])),distinct=new Set();let hasTreat=false,recoveryAt=null;
 // Timestamp plus stable insertion order handles batches and legacy saves.
 const ordered=entries.map((entry,index)=>({entry,index})).sort((a,b)=>Date.parse(a.entry.timestamp)-Date.parse(b.entry.timestamp)||a.index-b.index);
 for(const {entry}of ordered){const food=foods.get(entry.foodId),tags=foodGroups(food);if(tags.length&&distinct.size===0&&hasTreat)recoveryAt=Date.parse(entry.timestamp);for(const tag of tags)distinct.add(tag);if(isTreatOrSoftDrink(food))hasTreat=true;}
 const target=[3,4,5,6].includes(save.settings.target)?save.settings.target:4,count=distinct.size;
 const recoveryProgress=recoveryAt===null?1:Math.max(0,Math.min(1,(now.getTime()-recoveryAt)/RECOVERY_MS));
 const healthy=entries.filter(e=>foodFeeling(foods.get(e.foodId))==='happy').length,lessNutritious=entries.filter(e=>foodFeeling(foods.get(e.foodId))==='unenthusiastic').length;
 const state=healthy>lessNutritious?(count>=target?BIRD_STATES.SUPER:BIRD_STATES.HAPPY):lessNutritious>healthy?BIRD_STATES.LOW:BIRD_STATES.NEUTRAL;
 return {state,source,day,groups:[...distinct],variety:count,target,hasTreat,healthy,lessNutritious,balance:healthy-lessNutritious,hydrated:distinct.has('water'),recoveryAt,recoveryProgress,readiness:Math.round(count/6*100)};
}
export function feedingReaction(save,foodId,{source='play',now=new Date()}={}){
 const food=save.catalog.find(f=>f.id===foodId),tags=foodGroups(food);
 const daily=birdDailyState(save,{source,now});
 const entries=source==='play'?(save.foodExperience?.playEntries||[]):save.diaryEntries.filter(e=>e.confirmed);
 const seen=new Set();for(const entry of entries.filter(e=>e.date===daily.day))for(const tag of foodGroups(save.catalog.find(f=>f.id===entry.foodId)))seen.add(tag);
 const discoveries=tags.filter(tag=>!seen.has(tag));
 const entry={id:'preview',foodId,timestamp:now.toISOString(),date:daily.day,confirmed:true};
 const preview=source==='play'?{...save,foodExperience:{...save.foodExperience,playEntries:[...entries,entry]}}:{...save,diaryEntries:[...save.diaryEntries,entry]};
 return {foodId,source,group:tags[0]||null,discoveries,kind:tags[0]?foodEffects[tags[0]].kind:isTreatOrSoftDrink(food)?'treat':'curious',daily,nextDaily:birdDailyState(preview,{source,now}),effect:tags[0]?foodEffects[tags[0]]:null};
}
