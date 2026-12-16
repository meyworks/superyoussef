import {localId} from './ids.js';
import {dayKey} from './domain.js';
import {adventureAccess} from './food-domain.js';
export const ISLAND='dinosaur-island';
export const checkpoints=[100,1900,3500,6100,8500,10000];
export function syncAdventure(save,now=new Date()){
 const p=save.adventureProgress,ids=new Set([...(p.unlockedIds||[]),...p.completedIds]);
 if(adventureAccess(save,now))ids.add(ISLAND);
 const changed=JSON.stringify(p.unlockedIds)!==JSON.stringify([...ids]);p.unlockedIds=[...ids];return changed;
}
export function startRun(save,{replay=false,now=new Date()}={}){
 const p=save.adventureProgress;syncAdventure(save,now);
 if(replay||!p.session||p.session.finished){const checkpoint=!replay&&!p.session?Math.max(0,Math.min(5,Number(p.checkpoint)||0)):0;p.session={id:localId(),startedAt:now.toISOString(),checkpoint,stars:[],knots:[],finished:false,activeSeconds:0,rescues:0};p.checkpoint=checkpoint;}
 return p.session;
}
export function checkpointRun(save,index){const r=startRun(save);r.checkpoint=Math.max(r.checkpoint,Math.max(0,Math.min(5,index)));save.adventureProgress.checkpoint=r.checkpoint;return r.checkpoint;}
export function collectStar(save,id){const r=startRun(save);if(r.stars.includes(id))return false;r.stars.push(id);return true;}
export function releaseKnot(save,index){const r=startRun(save);if(![0,1,2].includes(index))return false;if(!r.knots.includes(index))r.knots.push(index);return r.knots.length===3;}
export function finishRun(save,now=new Date()){
 const p=save.adventureProgress,r=p.session;if(!r||r.finished||r.knots.length!==3)return false;
 r.finished=true;r.finishedAt=now.toISOString();
 if(!save.inventory.some(x=>x.id==='dino-egg'))save.inventory.push({id:'dino-egg',earnedAt:now.toISOString(),stage:0,placed:true});
 if(!p.completedIds.includes(ISLAND))p.completedIds.push(ISLAND);
 p.unlockedIds=[...new Set([...(p.unlockedIds||[]),ISLAND])];p.completions.push(now.toISOString());p.checkpoint=0;
 p.bestStars=Math.max(p.bestStars||0,r.stars.length);return true;
}
export function eggProgress(save,now=new Date()){
 const egg=save.inventory.find(x=>x.id==='dino-egg');if(!egg)return null;
 const toDay=d=>Date.parse(dayKey(new Date(d),save.settings.timezone)+'T00:00:00Z');
 const age=Math.max(0,Math.floor((toDay(now)-toDay(egg.earnedAt))/86400000));
 egg.stage=Math.max(Number(egg.stage)||0,Math.min(3,age));
 if(egg.stage===3){egg.hatchedAt||=now.toISOString();save.adventureProgress.babyOwned=true;}
 return{egg,stage:egg.stage,key:egg.stage===3?'baby':`egg-${egg.stage}`};
}
// Canonical CSS-pixel coordinates at 390px. World is scaled as a unit for mobile.
export function islandPlatforms(){
 const result=[];
 const ground=(x,width,dy=0)=>result.push({x,width,dy,kind:'ground'});
 const log=(x,width,dy=0)=>result.push({x,width,dy,kind:'log'});
 ground(-180,930);ground(790,500,-28);ground(1350,560,0);ground(1960,560,-38);ground(2570,850,0);
 for(let i=0;i<8;i++)log(3400+i*325,255,i%2?-36:0);
 ground(6020,950);ground(7040,640,-38);ground(7740,720,0);ground(8515,750,-28);ground(9300,1600);
 return result;
}
