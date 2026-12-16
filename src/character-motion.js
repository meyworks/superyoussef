const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const actionDurations={wave:1900,dance:2400,jump:1500,laugh:1700,celebrate:2100,rest:1800,feed:1900};
export function solveTwoBone(hip,foot,upperLength,lowerLength,bend=1){
 const dx=foot.x-hip.x,dy=foot.y-hip.y;
 const distance=clamp(Math.hypot(dx,dy),Math.abs(upperLength-lowerLength)+.001,upperLength+lowerLength-.001);
 const direction=Math.atan2(dy,dx);
 const spread=Math.acos(clamp((upperLength**2+distance**2-lowerLength**2)/(2*upperLength*distance),-1,1));
 const upper=direction+spread*bend;
 const knee={x:hip.x+Math.cos(upper)*upperLength,y:hip.y+Math.sin(upper)*upperLength};
 const lower=Math.atan2(foot.y-knee.y,foot.x-knee.x);
 return{upper,lower,knee};
}
export function sampleMotion(action,elapsed,time,calm=false){
 const p=clamp(elapsed/(actionDurations[action]||1500),0,1),envelope=Math.sin(p*Math.PI);
 const pose={pelvisX:0,pelvisY:0,torso:0,head:0,leftArm:0,rightArm:0,leftElbow:0,rightElbow:0,leftWrist:0,rightWrist:0,leftLift:0,rightLift:0,flight:0,palm:0,mouth:0};
 if(calm)return pose;
 const t=time/1000;
 pose.pelvisX=Math.sin(t*.9)*1.2;pose.pelvisY=Math.sin(t*1.9)*1.1;pose.torso=Math.sin(t*1.9)*.18;
 pose.leftArm+=Math.sin(t*1.4)*1;pose.rightArm-=Math.sin(t*1.4)*.8;pose.head=Math.sin(t*.8)*.3;
 if(action==='wave'){
  // Fold the forearm first, then lift the shoulder. The old simultaneous lift
  // swept the long connected hand beyond a narrow portrait screen.
  pose.leftArm+=envelope*72-85*Math.sin(envelope*Math.PI);pose.leftElbow=Math.pow(envelope,.35)*(130+Math.sin(p*Math.PI*7)*8);pose.leftWrist=Math.sin(p*Math.PI*7)*envelope*7;pose.palm=Math.min(1,envelope*3);pose.head=-2*envelope;
 }else if(action==='dance'||action==='celebrate'){
  const beat=Math.sin(p*Math.PI*8)*envelope;
  pose.pelvisX=beat*11;pose.pelvisY=(1-Math.cos(p*Math.PI*16))*envelope*4;pose.torso=-beat*1.6;pose.head=beat*2;
  pose.leftArm=beat*14;pose.rightArm=-beat*14;pose.leftElbow=envelope*15+beat*6;pose.rightElbow=-envelope*15+beat*6;
  pose.leftLift=Math.max(0,beat)*11;pose.rightLift=Math.max(0,-beat)*11;pose.mouth=envelope;
 }else if(action==='jump'){
  if(p<.23){const prep=Math.sin(p/.23*Math.PI/2);pose.pelvisY=prep*30;pose.leftArm=-prep*14;pose.rightArm=prep*14;pose.head=prep*2;}
  else if(p<.72){const air=(p-.23)/.49;pose.flight=Math.sin(air*Math.PI)*42;pose.pelvisY=0;pose.leftLift=Math.sin(air*Math.PI)*35;pose.rightLift=Math.sin(air*Math.PI)*25;pose.leftArm=18*Math.sin(air*Math.PI);pose.rightArm=-18*Math.sin(air*Math.PI);pose.leftElbow=20*Math.sin(air*Math.PI);pose.rightElbow=-20*Math.sin(air*Math.PI);}
  else{pose.pelvisY=Math.sin((p-.72)/.28*Math.PI)*22;}
  pose.mouth=envelope;
 }else if(action==='feed'){
  // Internal articulation validation for hand-to-mouth motion. No food logging,
  // refrigerator, feeding screen or child-facing feature is introduced here.
  pose.rightArm=envelope*100;pose.rightElbow=envelope*105;pose.rightWrist=-envelope*5;pose.mouth=envelope*.3;
 }else if(action==='laugh'){
  pose.head=Math.sin(p*Math.PI*11)*envelope*1.4;pose.torso=Math.sin(p*Math.PI*11)*envelope*.38;pose.leftElbow=10*envelope;pose.rightElbow=-8*envelope;pose.mouth=envelope;
 }else if(action==='rest'){pose.head=envelope*4;pose.leftArm=-envelope*2;pose.rightArm=envelope*2;}
 return pose;
}
