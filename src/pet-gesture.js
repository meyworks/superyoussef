export const PET_REGIONS=[
 ['left-foot',8,96,24,19],['right-foot',53,96,24,19],['tail',-62,55,25,31],['face',34,-30,47,33],['head',12,-74,64,38],['belly',24,42,60,48],
];
export function petRegion(x,y){return PET_REGIONS.find(([,cx,cy,rx,ry])=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1)?.[0]||null;}
export class PetGesture{
 constructor(){this.taps=[];}
 start(id,region,x,y,time){if(this.active||!region)return false;this.active={id,region,x,y,lastX:x,lastY:y,lastTime:time,started:time,distance:0,stroke:false};return true;}
 move(id,x,y,time){const a=this.active;if(!a||a.id!==id)return null;const d=Math.hypot(x-a.lastX,y-a.lastY),speed=d/Math.max(1,time-a.lastTime);a.distance+=d;a.lastX=x;a.lastY=y;a.lastTime=time;
  if(['head','face','belly'].includes(a.region)&&a.distance>14&&speed<1.3)a.stroke=true;
  return{...a,kind:a.stroke?'stroke':a.region==='tail'&&a.distance>10?'tail-drag':time-a.started>600&&a.distance<10?'hold':'move',x,y};
 }
 end(id,time){const a=this.active;if(!a||a.id!==id)return null;this.active=null;const kind=a.stroke?'stroke-end':a.region==='tail'&&a.distance>10?'tail-drag':time-a.started>600?'hold':a.distance>14?'drag':'tap';this.taps=this.taps.filter(t=>time-t<1000);if(kind==='tap'&&['face','head'].includes(a.region))this.taps.push(time);const tumble=this.taps.length>=4;if(tumble)this.taps=[];return{...a,kind,tumble};}
 cancel(){this.active=null;}
}
