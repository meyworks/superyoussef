const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const radians=d=>d*Math.PI/180;
export const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function mapUpperPoint(point,model){return{x:(point.x-model.map.sourceNeck[0])*model.map.scale+model.map.targetNeck[0],y:(point.y-model.map.sourceNeck[1])*model.map.scale+model.map.targetNeck[1]};}
function rotateAround(p,c,angle){const s=Math.sin(angle),co=Math.cos(angle),x=p.x-c.x,y=p.y-c.y;return{x:c.x+x*co-y*s,y:c.y+x*s+y*co};}
function lineDistance(p,a,b){const vx=b[0]-a[0],vy=b[1]-a[1],t=clamp(((p.x-a[0])*vx+(p.y-a[1])*vy)/(vx*vx+vy*vy),0,1);return Math.hypot(p.x-a[0]-t*vx,p.y-a[1]-t*vy);}
export function armBind(point,model,forceSide=null){
 const side=forceSide||(point.x<model.size[0]*.5?'left':'right'),arm=model.arms[side];
 const boundary=side==='left'?390-55*smoothstep(330,570,point.y)-35*smoothstep(820,1050,point.y):800+60*smoothstep(330,570,point.y)+40*smoothstep(820,1050,point.y);
 const membership=forceSide?1:side==='left'?1-smoothstep(boundary-28,boundary+28,point.x):smoothstep(boundary-28,boundary+28,point.x);
 const s={x:arm.shoulder[0],y:arm.shoulder[1]},e={x:arm.elbow[0],y:arm.elbow[1]},w={x:arm.wrist[0],y:arm.wrist[1]};
 const ux=e.x-s.x,uy=e.y-s.y,ul=Math.hypot(ux,uy),lx=w.x-e.x,ly=w.y-e.y,ll=Math.hypot(lx,ly);
 const shoulderProjection=((point.x-s.x)*ux+(point.y-s.y)*uy)/ul;
 const elbowProjection=((point.x-e.x)*lx+(point.y-e.y)*ly)/ll;
 const wristProjection=((point.x-w.x)*lx+(point.y-w.y)*ly)/ll;
 const seam=model.shoulderSeams?.[side]||[];let distance=1e6;for(let i=1;i<seam.length;i++)distance=Math.min(distance,lineDistance(point,seam[i-1],seam[i]));
 const pin=1-(1-smoothstep(12,62,distance))*(1-smoothstep(440,540,point.y));
 return{side,membership,s,e,w,shoulderWeight:smoothstep(-65,210,shoulderProjection)*pin,elbowWeight:smoothstep(-72,72,elbowProjection),wristWeight:smoothstep(-28,34,wristProjection),front:elbowProjection>-55,order:elbowProjection};
}
export function deformUpperPoint(point,pose,model,bind=armBind(point,model)){
 if(bind.membership<.00001)return mapUpperPoint(point,model);
 const left=bind.side==='left',a=radians(left?pose.leftArm:pose.rightArm),b=radians(clamp(left?pose.leftElbow:pose.rightElbow,-142,142)),c=radians(left?pose.leftWrist:pose.rightWrist);
 let p=rotateAround(point,bind.w,c*bind.wristWeight);
 p=rotateAround(p,bind.e,b*bind.elbowWeight);
 p=rotateAround(p,bind.s,a*bind.shoulderWeight);
 p={x:point.x+(p.x-point.x)*bind.membership,y:point.y+(p.y-point.y)*bind.membership};
 return mapUpperPoint(p,model);
}
