// Restrained native-art poses. One writer; no torso displacement or whole-character spin.
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function petPerformance(type,elapsed,duration=2000){
 const w=smooth(elapsed/220)*(1-smooth((elapsed-duration+450)/450)),t=elapsed/1000;
 const p={head:0,torsoX:0,torsoY:0,lean:0,left:0,right:0,closed:false,mouth:0};
 if(['stroke','wash'].includes(type)){p.head=-2*w;p.closed=true;p.left=-2*w;p.right=2*w;}
 if(['poke','tumble'].includes(type))p.head=-3*Math.sin(Math.min(1,elapsed/650)*Math.PI)*w;
 if(type==='belly'){p.head=Math.sin(t*4)*1.5*w;p.left=-3*w;p.right=3*w;}
 if(type==='tail')p.head=-3*w;if(type.includes('foot'))p.head=(type==='left-foot'?2:-2)*w;
 if(['stretch','dry'].includes(type)){p.left=-5*w;p.right=5*w;p.head=-1.5*w;}
 if(type==='settle'){p.head=2*w;p.closed=elapsed>1000;}
 if(type==='milk'){p.head=elapsed>2000?-3*w:0;p.right=-4*w;}
 if(type==='phone')p.head=Math.sin(t*2)*1.5*w;
 if(type==='pie'){p.head=-2*w;p.closed=elapsed>500&&elapsed<1000;}
 return p;
}
