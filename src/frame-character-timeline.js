// Complete image frames only. No per-limb transforms, scaling or rotation.
export function frameAt(sequence,fps,elapsed,calm=false){
 if(calm)return sequence[0];
 return sequence[Math.max(0,Math.min(sequence.length-1,Math.floor(elapsed*fps/1000)))];
}
export function frameCharacterLayout(w,h){
 const baseline=h-104,height=Math.min(h-280,w*1.66),scale=height/1480;
 return{x:w/2,baseline,scale,left:w/2-512*scale,top:baseline-1510*scale};
}
