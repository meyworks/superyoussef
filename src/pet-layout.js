import {roomZones} from './ui-layout.js';
// One shared layout drives the rig and touch targets at every portrait size.
export function petLayout(w,h,room=false) {
 const previousHeight=Math.min(h-280,w*1.53)/1.20;
 const height=previousHeight*1.20;
 const baseline=h-104;const z=roomZones(w,h);
 const scale=height/1536;
 const x=w*.5;
 const left=x-512*scale,top=baseline-height;
 return {w,h,height,previousHeight,sizeIncrease:height/previousHeight-1,baseline,scale,x,left,top,
  hero:{x:left+205*scale,y:top+10*scale,width:640*scale,height:height-10*scale},
  face:{x:left+245*scale,y:top+45*scale,width:480*scale,height:450*scale},
  tummy:{x:left+547*scale,y:top+831*scale,r:180*scale},
  props:{
   train:{x:z.left,y:z.toy,width:Math.max(70,w*.27)},
   car:{x:z.right,y:z.toy,width:Math.max(70,w*.23)},
   chest:{x:z.right,y:z.bed,width:Math.max(64,w*.22)},
   bed:{x:z.left,y:z.bed,width:w*.34},
   lamp:{x:z.left,y:z.lamp,width:Math.max(64,w*.18)},
   nest:{x:z.right,y:z.lamp,width:Math.max(70,w*.24)},
  },room};
}
export function rectForProp(p,ratio){const height=p.width/ratio;return{x:p.x-p.width/2,y:p.y-height,width:p.width,height};}
