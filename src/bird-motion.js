const mix=(a,b,t)=>a+(b-a)*t;
// Pose only: the mood is supplied by the daily-history engine, never inferred here.
export function birdPose(daily,time,{calm=false,touch=false,resting=false,flying=false,reaction=null,peck=false,instant=null,lookDirection=0}={}){
 const phase=time/1000,state=daily.state,low=state==='low-energy',recover=state==='recovering',happy=state==='happy',superBird=state==='super';
 const recovery=recover?daily.recoveryProgress:low?0:1,active=happy||superBird;
 const amplitude=flying?29:superBird?35:happy?23:recover?mix(2,20,recovery):low?1.5:4;
 const speed=flying?15:superBird?18:happy?11:recover?mix(1.4,9,recovery):low?1.1:2.8;
 const droop=low?-56:recover?mix(-56,-9,recovery):-9;
 const yawn=low&&phase%8.5<1.4;
 const sleep=resting?1:flying?0:low?(calm||phase%8.5>1.5&&phase%8.5<5.2?1:0):0;
 const blink=low?(yawn||phase%4<.9):recover&&recovery<.4?phase%2<.6:phase%3.6<.16;
 const pose={
  sleep,blink,wing:calm?droop:droop+Math.sin(phase*speed)*(touch&&!low&&!recover?Math.max(15,amplitude):amplitude),
  headAngle:low?8:recover?mix(8,0,recovery):calm?0:Math.sin(phase*1.7)*(touch?5:active?2:1),
  headY:20+(low?12:recover?mix(12,0,recovery):0),bodyScale:calm?1:1+Math.sin(phase*(low?1.1:2.5))*.009,
  x:calm?0:superBird?Math.sin(phase*1.9)*5:touch&&!low?Math.sin(phase*7)*3:0,
  y:calm?0:low?2:recover?mix(2,-Math.abs(Math.sin(phase*2.8))*5,recovery):superBird?-18+Math.sin(phase*3)*10:happy?-Math.abs(Math.sin(phase*3.8))*7:Math.sin(phase*2.5)*1.5,
  glow:resting?.04:low?.035:recover?mix(.04,.32,recovery):superBird?.65:happy?.28:.12,
  stars:superBird,hydrated:daily.hydrated,flight:flying||superBird,
 };
 // Existing pet play remains a brief expression layered over the daily state.
 // It never promotes the persistent mood, grants powers or erases low energy.
 if(!calm&&!low&&!recover){
  if(reaction==='dance'){pose.x+=Math.sin(phase*16)*7;pose.y+=Math.sin(phase*17)*3;}
  if(reaction==='curious')pose.headAngle=Math.sin(phase*3)*9;
  if(reaction==='laugh'){pose.blink=Math.sin(phase*16)>0;pose.headAngle=Math.sin(phase*14)*3;}
  if(peck){pose.headAngle=12+Math.sin(phase*20)*9;pose.blink=Math.sin(phase*18)>0;}
 }
 // A short food expression is visual only; it cannot mutate the daily state.
 if(instant){
  const w=Math.max(0,Math.min(1,instant.weight??1)),happyFood=instant.feeling==='happy',quiet=instant.feeling==='unenthusiastic';
  const wing=happyFood?-6+(calm?0:Math.sin(phase*18)*35):quiet?-58+(calm?0:Math.sin(phase*2)*2):-10;
  const target={sleep:0,wing,headAngle:(quiet?8:happyFood?-3:4)+lookDirection*4,headY:quiet?29:18,glow:happyFood?.4:quiet?.07:.15};
  for(const key of Object.keys(target))pose[key]=mix(pose[key],target[key],w);
  if(w>.5){pose.blink=quiet?phase%3.2<1.8:happyFood?phase%2.8<.12:pose.blink;pose.stars=false;}
 }
 pose.headAngle+=lookDirection*3;
 return pose;
}
