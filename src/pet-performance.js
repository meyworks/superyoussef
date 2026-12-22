// Local joint performances. Feet/head/torso move independently; smooth anticipation and recovery.
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function petPerformance(type,elapsed,duration=2000){const attack=smooth(elapsed/180),recovery=1-smooth((elapsed-(duration-380))/380),weight=attack*recovery,t=elapsed/1000,p={head:0,torsoX:0,torsoY:0,lean:0,left:0,right:0,closed:false,mouth:0};
 if(['stroke','wash'].includes(type)){p.head=-7*weight;p.torsoX=2*weight;p.closed=true;p.left=-8*weight;p.right=8*weight;}
 if(type==='poke'){p.head=(elapsed<220?-10:6*Math.exp(-(elapsed-220)/350))*weight;p.torsoX=-2*weight;p.mouth=.7*weight;}
 if(type==='belly'){p.head=8*Math.sin(t*8)*weight;p.torsoY=2*weight;p.mouth=(.3+.5*Math.abs(Math.sin(t*11)))*weight;p.left=12*weight;p.right=-12*weight;}
 if(type==='tail'){p.head=-15*weight;p.torsoX=3*weight;p.torsoY=-4*Math.sin(Math.PI*Math.min(1,elapsed/750))*weight;p.left=Math.sin(t*17)*17*weight;p.right=-p.left;}
 if(type.includes('foot')){p.head=(type==='left-foot'?8:-8)*weight;p.torsoX=(type==='left-foot'?3:-3)*weight;p.left=Math.sin(t*14)*10*weight;p.right=-p.left;}
 if(['stretch','dry'].includes(type)){p.head=Math.sin(t*5)*8*weight;p.left=18*Math.sin(Math.PI*Math.min(1,elapsed/1500))*weight;p.right=-p.left;p.torsoY=-2*weight;}
 if(type==='settle'){p.head=5*weight;p.closed=elapsed>900;p.mouth=elapsed<1100?Math.sin(Math.PI*Math.min(1,elapsed/1100))*.8:0;}
 if(type==='milk'){p.head=elapsed>2100?-9*weight:6*weight;p.right=-15*weight;p.mouth=elapsed>2100?.45+Math.sin(t*12)*.25:0;}
 if(type==='scratch'){p.head=8*weight;p.torsoX=-4*weight;p.torsoY=-2*weight;p.left=15*weight;p.right=-5*weight;}
 if(type==='phone'){p.head=Math.sin(t*7)*7*weight;p.left=12*weight;p.mouth=(.4+.3*Math.sin(t*18))*weight;}
 if(type==='pie'){p.head=(elapsed<800?-10:Math.sin(t*5)*5)*weight;p.closed=elapsed>550&&elapsed<1000;p.right=elapsed>2500?25*weight:0;}
 return p;
}
