// Shared coordinate space for DOM input, Phaser drawing and visible tool contact.
const masks=new WeakMap();
export function canvasMap(scene){
 const canvas=scene.game.canvas.getBoundingClientRect(),shell=document.getElementById('shell').getBoundingClientRect();
 const sx=canvas.width/scene.scale.width||1,sy=canvas.height/scene.scale.height||1;
 return{sx,sy,left:canvas.left-shell.left,top:canvas.top-shell.top,fromClient(x,y){return{x:(x-canvas.left)/sx,y:(y-canvas.top)/sy};},toHUD(x,y){return{x:canvas.left-shell.left+x*sx,y:canvas.top-shell.top+y*sy};}};
}
function alpha(node,x,y){
 if(!node?.scene||!node.visible||node.alpha<.05)return false;
 const source=node.texture.getSourceImage();let mask=masks.get(source);
 if(!mask){const c=document.createElement('canvas');c.width=source.width;c.height=source.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);mask={w:c.width,h:c.height,pixels:ctx.getImageData(0,0,c.width,c.height).data};masks.set(source,mask);}
 const p=node.getWorldTransformMatrix().applyInverse(x,y);let px=Math.floor(p.x+node.displayOriginX),py=Math.floor(p.y+node.displayOriginY);
 if(node.flipX)px=mask.w-1-px;if(node.flipY)py=mask.h-1-py;
 return px>=0&&py>=0&&px<mask.w&&py<mask.h&&mask.pixels[(py*mask.w+px)*4+3]>50;
}
export function touchesBird(scene,point,radius=0){
 const parts=[scene.head,scene.body,scene.leftWing,scene.rightWing,scene.sleep,...(scene.pet?.rig.feet||[]),scene.pet?.rig.tail];
 const offsets=radius?[[0,0],[-radius,0],[radius,0],[0,-radius],[0,radius]]:[[0,0]];
 return offsets.some(([dx,dy])=>parts.some(n=>alpha(n,point.x+dx,point.y+dy)));
}
export function sweptContact(from,to,hit,step=6){
 const distance=Math.hypot(to.x-from.x,to.y-from.y);if(!distance)return{distance:0,point:to};
 const count=Math.max(1,Math.ceil(distance/step));let length=0,last=to;
 for(let i=0;i<count;i++){const t=(i+.5)/count,p={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};if(hit(p)){length+=distance/count;last=p;}}
 return{distance:length,point:last};
}
