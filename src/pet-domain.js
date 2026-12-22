export const PET_APPEARANCE=Object.freeze({feathers:['blue','teal','violet'],eyes:['blue','green','amber'],hat:['none','cap'],glasses:['none','round'],goggles:['gold','silver'],cape:['red','teal','violet'],costume:['original','cosmic']});
export const defaultAppearance=()=>Object.fromEntries(Object.entries(PET_APPEARANCE).map(([k,v])=>[k,v[0]]));
const clamp=x=>Math.max(0,Math.min(100,x));
export function care(save,now=Date.now()){
 const p=save.petCare||={version:1,energy:90,cleanliness:90,sleeping:false,lamp:true,updatedAt:now,appearance:defaultAppearance()};
 p.bath ||= {wetness:0,lather:0,washed:0}; p.room ||= 'tummy'; p.appearance ||= {}; for(const [key,values] of Object.entries(PET_APPEARANCE))p.appearance[key] ??= values[0];
 if(p.sleeping){p.energy=clamp(p.energy+Math.max(0,Math.min(120,(now-p.updatedAt)/1000))*2);}
 p.updatedAt=now;return p;
}
export function playCare(save,seconds,{active=true,dirty=false}={}){const p=care(save);if(!p.sleeping&&active){p.energy=clamp(p.energy-Math.min(1,seconds)*.035);if(dirty)p.cleanliness=clamp(p.cleanliness-Math.min(1,seconds)*.03);}return p;}
export function sleepPet(save,on,now=Date.now()){const p=care(save,now);p.sleeping=!!on;p.lamp=!on;return p;}
export function cleanPet(save,amount){const p=care(save);p.cleanliness=clamp(p.cleanliness+amount);return p;}
export function customizePet(save,key,value){if(!PET_APPEARANCE[key]?.includes(value))throw Error('Invalid pet appearance');care(save).appearance[key]=value;return care(save).appearance;}
export function restorePetLook(save){care(save).appearance=defaultAppearance();}
export function validatePet(p){if(!p||typeof p!=='object'||p.version!==1||![p.energy,p.cleanliness].every(v=>Number.isFinite(v)&&v>=0&&v<=100)||!Number.isFinite(p.updatedAt)||typeof p.sleeping!=='boolean'||typeof p.lamp!=='boolean')throw Error('Invalid pet care');if(p.bath&&Object.values(p.bath).some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('Invalid bath state');for(const[k,v]of Object.entries(p.appearance||{}))if(!PET_APPEARANCE[k]?.includes(v))throw Error('Invalid pet appearance');return p;}

// Progress follows completed contact distance and actual water contact, never control taps.
export function bathContact(save,{soap=0,towel=0,water=0}={}){const p=care(save),b=p.bath;const lather=Math.min(1-b.lather,Math.max(0,soap)/500);b.lather+=lather;b.washed=Math.min(1,b.washed+lather);const rinse=Math.min(b.lather,Math.max(0,water)*.16);b.lather-=rinse;b.wetness=Math.min(1,b.wetness+Math.max(0,water)*.25);p.cleanliness=clamp(p.cleanliness+rinse*32);const dry=Math.min(b.wetness,Math.max(0,towel)/420);b.wetness-=dry;p.cleanliness=clamp(p.cleanliness+dry*5);return{lather,rinse,dry};}

export const fullyRested=save=>{const p=care(save);return p.sleeping&&p.energy>=100;};
