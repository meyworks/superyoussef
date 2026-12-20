export const PET_APPEARANCE=Object.freeze({feathers:['blue','teal','violet'],eyes:['blue','green','amber'],hat:['none','cap'],glasses:['none','round'],goggles:['gold','silver'],cape:['red','teal','violet'],costume:['original','cosmic']});
export const defaultAppearance=()=>Object.fromEntries(Object.entries(PET_APPEARANCE).map(([k,v])=>[k,v[0]]));
const clamp=x=>Math.max(0,Math.min(100,x));
export function care(save,now=Date.now()){
 const p=save.petCare||={version:1,energy:90,cleanliness:90,sleeping:false,lamp:true,updatedAt:now,appearance:defaultAppearance()};
 p.appearance ||= {}; for(const [key,values] of Object.entries(PET_APPEARANCE))p.appearance[key] ??= values[0];
 if(p.sleeping){p.energy=clamp(p.energy+Math.max(0,Math.min(120,(now-p.updatedAt)/1000))*2);}
 p.updatedAt=now;return p;
}
export function playCare(save,seconds,{active=true}={}){const p=care(save);if(!p.sleeping&&active){p.energy=clamp(p.energy-Math.min(1,seconds)*.035);p.cleanliness=clamp(p.cleanliness-Math.min(1,seconds)*.008);}return p;}
export function sleepPet(save,on,now=Date.now()){const p=care(save,now);p.sleeping=!!on;p.lamp=!on;return p;}
export function cleanPet(save,amount){const p=care(save);p.cleanliness=clamp(p.cleanliness+amount);return p;}
export function customizePet(save,key,value){if(!PET_APPEARANCE[key]?.includes(value))throw Error('Invalid pet appearance');care(save).appearance[key]=value;return care(save).appearance;}
export function restorePetLook(save){care(save).appearance=defaultAppearance();}
export function validatePet(p){if(!p||typeof p!=='object'||p.version!==1||![p.energy,p.cleanliness].every(v=>Number.isFinite(v)&&v>=0&&v<=100)||!Number.isFinite(p.updatedAt)||typeof p.sleeping!=='boolean'||typeof p.lamp!=='boolean')throw Error('Invalid pet care');for(const[k,v]of Object.entries(p.appearance||{}))if(!PET_APPEARANCE[k]?.includes(v))throw Error('Invalid pet appearance');return p;}
