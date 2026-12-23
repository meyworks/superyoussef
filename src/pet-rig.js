import Phaser from 'phaser';
import {petRegion} from './pet-gesture.js';
const FEATHERS={blue:null,teal:[.32,1,.82],violet:[.86,.42,1]},EYES={blue:null,green:[.35,1,.45],amber:[1,.69,.18]},CAPES={red:null,teal:[.18,.9,.8],violet:[.7,.25,1]};
// All masks and mesh regions derive from the SAME approved native-resolution artwork.
// No newly generated anatomical parts or per-frame PNG switching are needed.
function texture(scene,key,image,paint){if(scene.textures.exists(key))return key;const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const x=c.getContext('2d');x.drawImage(image,0,0);paint?.(x,c);scene.textures.addCanvas(key,c);return key;}
export function tintPixels(ctx,c,appearance,wholeFeather=false){const im=ctx.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const x=(i/4)%c.width,y=Math.floor(i/4/c.width),r=d[i],g=d[i+1],b=d[i+2],blue=b-r>85&&b>g*.95;let color;
 const iris=!wholeFeather&&(((x/c.width-.5575)/.065)**2+((y/c.height-.366)/.065)**2<1||((x/c.width-.7675)/.048)**2+((y/c.height-.343)/.06)**2<1);
 if(blue&&!iris&&appearance.feathers!=='blue')color=FEATHERS[appearance.feathers];
 if(blue&&iris&&appearance.eyes!=='blue')color=EYES[appearance.eyes];
 if(r>g*1.5&&r>b*1.8&&y>c.height*.55&&(y<c.height*.87||x<c.width*.38)&&appearance.cape!=='red')color=CAPES[appearance.cape];
 if(appearance.goggles==='silver'&&y<c.height*.33&&r>160&&g>90&&b<120)color=[.9,.94,1];
 if(color){const l=Math.max(r,g,b);d[i]=l*color[0];d[i+1]=l*color[1];d[i+2]=l*color[2];}}
 ctx.putImageData(im,0,0);
}
export class PetRig{
 constructor(scene){
  texture(scene,'pet-foam',scene.textures.get('pet-cream').getSourceImage(),(ctx,c)=>{const im=ctx.getImageData(0,0,c.width,c.height),p=im.data;for(let i=0;i<p.length;i+=4)if(p[i]>p[i+1]*1.12&&p[i]>p[i+2]*1.12)p[i+3]=0;ctx.putImageData(im,0,0);});
this.scene=scene;this.root=scene.bird;this.animator=scene.birdAnimator;this.gaze={x:0,y:0};this.look='';
  this.tail=scene.add.image(-60,57,'v2-wing-left').setDisplaySize(48,60).setAngle(-42);this.root.addAt(this.tail,0);
  this.feet=[scene.add.image(7,91,'rig-bird-body-idle'),scene.add.image(53,91,'rig-bird-body-idle')];this.root.add(this.feet);
  this.hat=scene.add.image(0,0,'pet-hat').setDisplaySize(110,73);this.glasses=scene.add.image(0,0,'pet-glasses').setDisplaySize(87,43.5);this.root.add([this.hat,this.glasses]);
  this.root.bringToTop(this.hat);this.root.bringToTop(this.glasses);this.cachedLooks=scene.textures.petLookCache||[];
  scene.head.setOrigin(.56,.56).setX(10.8);this.animator.headBaseY=11.88;
  const parts=new Set([scene.leftWing,scene.rightWing,scene.body,scene.head,this.tail,...this.feet,this.hat,this.glasses]);
  const ordered=this.root.list.filter(n=>parts.has(n));this.awakeGroup=scene.add.container(0,0);this.root.add(this.awakeGroup);this.awakeGroup.add(ordered);this.root.moveBelow(this.awakeGroup,scene.sleep);this.restPose=0;
  this.bedMaskShape=scene.make.graphics({x:0,y:0,add:false});this.bedMask=this.bedMaskShape.createGeometryMask();

 }
 apply(appearance){
  const signature=JSON.stringify(appearance);if(this.look===signature)return;this.look=signature;this.appearance=appearance;const scene=this.scene,code=Object.values(appearance).join('-');
  for(const state of ['idle','blink']){const original=scene.textures.get('rig-bird-body-idle').getSourceImage(),headSource=scene.textures.get('rig-bird-head-'+state).getSourceImage();texture(scene,`pet-full-${code}-${state}`,original,(x,c)=>{x.drawImage(headSource,0,0);tintPixels(x,c,appearance);});
   const colored=scene.textures.get(`pet-full-${code}-${state}`).getSourceImage(),w=colored.width,h=colored.height;
   texture(scene,`pet-head-${code}-${state}`,colored,x=>{x.globalCompositeOperation='destination-in';x.drawImage(headSource,0,0);x.globalCompositeOperation='source-over';});
   texture(scene,`pet-body-${code}-${state}`,colored,x=>{x.globalCompositeOperation='destination-in';x.drawImage(original,0,0);x.globalCompositeOperation='source-over';x.clearRect(w*.39,h*.87,w*.57,h*.13);});
   for(const[i,box]of [[.39,.87,.27,.13],[.66,.87,.3,.13]].entries())texture(scene,`pet-foot-${code}-${i}`,colored,(x,c)=>{const tmp=document.createElement('canvas');tmp.width=w*box[2];tmp.height=h*box[3];tmp.getContext('2d').drawImage(colored,w*box[0],h*box[1],tmp.width,tmp.height,0,0,tmp.width,tmp.height);c.width=tmp.width;c.height=tmp.height;x.drawImage(tmp,0,0);});
  }
  this.keys={idle:`pet-head-${code}-idle`,blink:`pet-head-${code}-blink`};this.animator.headKeys=this.keys;scene.body.setTexture(`pet-body-${code}-idle`);
  const sleepSource=scene.textures.get('v2-bird-sleep').getSourceImage();texture(scene,`pet-sleep-${code}`,sleepSource,(x,c)=>tintPixels(x,c,appearance));scene.sleep.setTexture(`pet-sleep-${code}`);
  this.feet.forEach((f,i)=>f.setTexture(`pet-foot-${code}-${i}`).setDisplaySize(i?54:48,26));this.hat.visible=appearance.hat==='cap';this.glasses.visible=appearance.glasses==='round';
  const t=FEATHERS[appearance.feathers];const color=t?Phaser.Display.Color.GetColor(255*t[0],255*t[1],255*t[2]):0xffffff;for(const [wing,originalKey]of [[scene.leftWing,'v2-wing-left'],[scene.rightWing,'v2-wing-right'],[this.tail,'v2-wing-left']]){const key=`pet-wing-${code}-${originalKey}`;texture(scene,key,scene.textures.get(originalKey).getSourceImage(),(ctx,c)=>tintPixels(ctx,c,appearance,true));wing.setTexture(key).clearTint();}
  this.cachedLooks=this.cachedLooks.filter(k=>k!==code);this.cachedLooks.push(code);while(this.cachedLooks.length>4){const old=this.cachedLooks.shift();for(const state of ['idle','blink'])for(const prefix of ['pet-full','pet-head','pet-body'])scene.textures.remove(`${prefix}-${old}-${state}`);for(const i of [0,1])scene.textures.remove(`pet-foot-${old}-${i}`);scene.textures.remove(`pet-sleep-${old}`);for(const side of ['left','right'])scene.textures.remove(`pet-wing-${old}-v2-wing-${side}`);}scene.textures.petLookCache=this.cachedLooks;
 }
 update(time,options={}){
  const scene=this.scene,head=scene.head,active=options.petAction||{},t=time/1000,calm=scene.app.save.settings.reducedMotion;
  const blink=options.petBlink||active.type==='stroke'||options.sleeping||head.texture.key===this.keys.blink;
  if(blink)head.setTexture(this.keys.blink);
  const tracking=Math.abs(this.gaze.x)+Math.abs(this.gaze.y)>.08,eyeSignature=this.look+':'+Math.round(this.gaze.x*20)+':'+Math.round(this.gaze.y*20);
  if(tracking&&!blink&&eyeSignature!==this.lastEyeSignature&&(!this.lastWarp||time-this.lastWarp>80)){
   this.lastWarp=time;const source=scene.textures.get(this.keys.idle).getSourceImage();this.warpSource=this.keys.idle;
   if(!this.warpCanvas){this.warpCanvas=document.createElement('canvas');this.warpCanvas.width=source.width;this.warpCanvas.height=source.height;this.warpTexture=scene.textures.addCanvas('pet-live-beak-'+scene.sys.settings.key,this.warpCanvas);}
   const ctx=this.warpCanvas.getContext('2d'),w=source.width,h=source.height;ctx.clearRect(0,0,w,h);ctx.drawImage(source,0,0);
   if(tracking&&!blink){const original=source.getContext('2d').getImageData(0,0,w,h).data;for(const[cx,cy,rx,ry]of [[.5575*w,.366*h,.06*w,.06*h],[.7675*w,.343*h,.045*w,.05*h]]){const x0=Math.floor(cx-rx),y0=Math.floor(cy-ry),width=Math.ceil(rx*2),height=Math.ceil(ry*2),patch=ctx.getImageData(x0,y0,width,height);for(let py=0;py<height;py++)for(let px=0;px<width;px++){const dx=(x0+px-cx)/rx,dy=(y0+py-cy)/ry,r=dx*dx+dy*dy;if(r>=1)continue;const weight=(1-r)**2,sx=Math.max(0,Math.min(w-1,Math.round(x0+px-this.gaze.x*3*weight))),sy=Math.max(0,Math.min(h-1,Math.round(y0+py-this.gaze.y*2*weight))),i=(sy*w+sx)*4,j=(py*width+px)*4;for(let k=0;k<4;k++)patch.data[j+k]=original[i+k];}ctx.putImageData(patch,x0,y0);}}
   this.warpTexture.refresh();this.lastEyeSignature=eyeSignature;head.setTexture(this.warpTexture);
  }else if(tracking&&!blink&&this.warpTexture&&this.lastEyeSignature===eyeSignature)head.setTexture(this.warpTexture);else if(!blink)head.setTexture(this.keys.idle);
  if(!scene.textures.exists('pet-water-bead'))texture(scene,'pet-water-bead',scene.textures.get('game-ui-water').getSourceImage(),(ctx,c)=>{const w=c.width,h=c.height;ctx.globalCompositeOperation='destination-in';ctx.beginPath();ctx.moveTo(w*.5,h*.15);ctx.bezierCurveTo(w*.64,h*.36,w*.82,h*.58,w*.78,h*.71);ctx.bezierCurveTo(w*.72,h*.92,w*.28,h*.92,w*.22,h*.71);ctx.bezierCurveTo(w*.18,h*.58,w*.36,h*.36,w*.5,h*.15);ctx.fill();ctx.globalCompositeOperation='source-over';});
  if(!this.wetSheen){this.wetSheen=scene.add.image(0,0,scene.body.texture.key).setTint(0x659eca);this.awakeGroup.add(this.wetSheen);this.awakeGroup.moveBelow(this.wetSheen,head);}
  this.wetSheen.setTexture(scene.body.texture.key).setPosition(scene.body.x,scene.body.y).setDisplaySize(scene.body.displayWidth,scene.body.displayHeight).setAlpha((options.wetness||0)*.24*scene.body.alpha);
  if(!this.wetDrops)this.wetDrops=[[-25,-12],[65,-10],[16,-93],[8,36],[42,50],[13,70],[-90,15],[100,10]].map(([x,y],i)=>{const image=scene.add.image(x,y,'pet-water-bead').setDisplaySize(11,16);this.awakeGroup.add(image);return{image,x,y,i};});
  for(const d of this.wetDrops){let x=d.x,y=d.y;if(d.i<3){const dx=x-10.8,dy=y-11.88,a=head.rotation;x=head.x+Math.cos(a)*dx-Math.sin(a)*dy;y=head.y+Math.sin(a)*dx+Math.cos(a)*dy;}d.image.setPosition(x,y).setAlpha((options.wetness||0)*.9*(d.i<3?head.alpha:scene.body.alpha)).setVisible((options.wetness||0)>.02);}
 const torsoVisible=scene.body.alpha;this.feet.forEach((f,i)=>{const lift=calm?0:active.type==='scratch'&&i===0?4-4*Math.max(0,Math.min(1,(time-active.started-650)/650)):active.type==='walk'?Math.max(0,Math.sin(t*5+i*Math.PI))*3:active.type===(i?'right-foot':'left-foot')?Math.sin(Math.min(1,(time-active.started)/1200)*Math.PI)*3:0;f.setPosition(i?56:5,86.5-lift).setAlpha(active.type==='toilet'?0:torsoVisible);f.angle=0;});
  this.tail.angle=-42+(calm?0:Math.sin(t*1.8)*.6);this.tail.alpha=torsoVisible;
  const a=head.rotation,place=(image,x,y)=>image.setPosition(head.x+Math.cos(a)*x-Math.sin(a)*y,head.y+Math.sin(a)*x+Math.cos(a)*y).setRotation(a).setAlpha(head.alpha);
  place(this.hat,5,-99);place(this.glasses,15,-41);this.glasses.rotation=head.rotation-.115;this.hat.visible=this.appearance.hat==='cap'&&head.alpha>.05;this.glasses.visible=this.appearance.glasses==='round'&&head.alpha>.05;
  const dt=Math.min(50,Math.max(1,time-(this.lastRestTime??time-16)));this.lastRestTime=time;
  const closedVisible=(this.animator.smoothed?.sleep||0)>=.5,settling=active.type==='settle',elapsed=time-(active.started||time);
  let target=options.petRoom&&(options.sleeping||closedVisible)?1:settling?Math.max(0,Math.min(1,(elapsed-200)/1000)):0;
  if(!options.petRoom)target=0;this.restPose+=(target-this.restPose)*(1-Math.exp(-dt/120));if(this.restPose<.002)this.restPose=0;
  const headSource=head.texture.getSourceImage(),eye=head.getLocalTransformMatrix().transformPoint(headSource.width*.6625-head.displayOriginX,headSource.height*.3545-head.displayOriginY);
  const sleepEye={x:scene.sleep.x+scene.sleep.displayWidth*.1473,y:scene.sleep.y+scene.sleep.displayHeight*.1036};
  this.awakeGroup.setPosition((sleepEye.x-eye.x)*this.restPose,(sleepEye.y-eye.y)*this.restPose);
  if(scene.pet?.room==='bedroom'&&scene.pet.bed&&this.restPose>.002){const front=scene.pet.bed.y+scene.pet.bed.displayHeight*.08,cut=front+(scene.scale.height-front)*(1-this.restPose);this.bedMaskShape.clear().fillStyle(0xffffff).fillRect(0,0,scene.scale.width,cut);this.awakeGroup.setMask(this.bedMask);}else this.awakeGroup.clearMask();

 }
 region(x,y){const local=this.awakeGroup.getWorldTransformMatrix().applyInverse(x,y);for(const[i,f]of this.feet.entries())if(((local.x-f.x)/24)**2+((local.y-f.y)/18)**2<=1)return i?'right-foot':'left-foot';const angle=-this.scene.head.rotation,dx=local.x-this.scene.head.x,dy=local.y-this.scene.head.y;const hx=10.8+dx*Math.cos(angle)-dy*Math.sin(angle),hy=11.88+dx*Math.sin(angle)+dy*Math.cos(angle),head=petRegion(hx,hy);if(['head','face'].includes(head))return head;const region=petRegion(local.x-this.scene.body.x,local.y-this.scene.body.y);return region?.endsWith('foot')?null:region;}
 dispose(){this.awakeGroup.clearMask();this.bedMask?.destroy();this.bedMaskShape?.destroy();if(this.warpTexture){if(this.scene.head?.scene)this.scene.head.setTexture('rig-bird-head-idle');this.scene.textures.remove(this.warpTexture.key);this.warpTexture=null;this.warpCanvas=null;}}
}
