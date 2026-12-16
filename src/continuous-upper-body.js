import Phaser from 'phaser';
import model from './continuous-arm-model.json';
import {armBind,mapUpperPoint,deformUpperPoint} from './arm-skinning.js';

// Two draw groups share a single continuous texture and identical skin mapping.
// Partitioning triangles controls hand/face occlusion; it never cuts the artwork.
export class ContinuousUpperBody {
 constructor(scene,chest){
  this.scene=scene;this.chest=chest;this.model=model;this.pose={leftArm:0,rightArm:0,leftElbow:0,rightElbow:0,leftWrist:0,rightWrist:0};this.meshes=[];this.tintTargets=[];this.nodes=[];
  this.back=scene.add.container();this.front=scene.add.container();
  const at=mapUpperPoint({x:0,y:0},model);
  if(scene.game.renderer.type!==Phaser.WEBGL){
   const image=scene.add.image(at.x,at.y,'arm-connected-body').setOrigin(0).setScale(model.map.scale);this.back.add(image);this.back.setTint=t=>image.setTint(t);this.mode='static-canvas-fallback';return;
  }
  this.mode='continuous-webgl-mesh';
  const shirt=scene.add.image(at.x,at.y,'arm-pinned-shirt').setOrigin(0).setScale(model.map.scale);this.back.add(shirt);this.tintTargets.push(shirt);
  const cols=model.grid[0],rows=model.grid[1];
  for(const side of ['left','right']){
  const nodes=new Map();
  const groups=[{xy:[],uv:[]},{xy:[],uv:[]}];
  for(const[x,y]of model.armCells[side]){
   const center={x:(x+.5)/cols*model.size[0],y:(y+.5)/rows*model.size[1]},bind=armBind(center,model,side),group=groups[bind.front?1:0];
   for(const[dx,dy]of[[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){
    const u=(x+dx)/cols,v=(y+dy)/rows,p=mapUpperPoint({x:u*model.size[0],y:v*model.size[1]},model);group.xy.push(p.x,-p.y);group.uv.push(u,v);
   }
  }
  for(let i=0;i<groups.length;i++){
   const group=groups[i],mesh=scene.add.mesh(0,0,`arm-${side}-surface`,undefined,group.xy,group.uv);
   mesh.setSize(1024,1024);mesh.setOrtho(1024,1024);mesh.hideCCW=false;mesh.ignoreDirtyCache=false;
   mesh.skinVertices=mesh.vertices.map(v=>{const key=`${Math.round(v.u*cols)},${Math.round(v.v*rows)}`;let node=nodes.get(key);if(!node){const source={x:v.u*model.size[0],y:v.v*model.size[1]};node={source,bind:armBind(source,model,side),position:mapUpperPoint(source,model)};nodes.set(key,node);}return{vertex:v,node};});
   mesh.faces.forEach(face=>{const p={x:(face.vertex1.u+face.vertex2.u+face.vertex3.u)/3*model.size[0],y:(face.vertex1.v+face.vertex2.v+face.vertex3.v)/3*model.size[1]};face.skinOrder=armBind(p,model,side).order;});
   mesh.faces.sort((a,b)=>a.skinOrder-b.skinOrder);mesh.depthSort=function(){return this;};
   this.meshes.push(mesh);this.tintTargets.push(mesh);(i===0?this.back:this.front).add(mesh);
  }
  this.nodes.push(...nodes.values());
  }
  this.back.setTint=t=>this.tintTargets.forEach(o=>o.setTint(t));this.front.setTint=()=>{};
  this.update(this.pose);
 }
 arm(side){const a=model.arms[side];return Object.fromEntries(['shoulder','elbow','wrist','tip'].map(key=>[key,mapUpperPoint({x:a[key][0],y:a[key][1]},model)]));}
 update(pose){
  this.pose=pose;
  for(const node of this.nodes)node.position=deformUpperPoint(node.source,pose,model,node.bind);
  for(const mesh of this.meshes){
   for(const item of mesh.skinVertices){item.vertex.x=item.node.position.x;item.vertex.y=-item.node.position.y;}
   // Container children are not independently stepped by all Phaser 3 paths.
   // Refresh projection exactly after skinning so there is no old-frame seam.
   mesh.dirtyCache[10]=1;mesh.preUpdate();
  }
 }
 handBounds(side){
  const box=model.arms[side].handBox,m=this.chest.getWorldTransformMatrix(),points=[];
  for(const[x,y]of[[box[0],box[1]],[box[2],box[1]],[box[0],box[3]],[box[2],box[3]],[model.arms[side].tip[0],model.arms[side].tip[1]]]){
   const point={x,y},p=deformUpperPoint(point,this.pose,model,armBind(point,model,side));points.push(m.transformPoint(p.x,p.y));
  }
  const minX=Math.min(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y));return{x:minX,y:minY,width:Math.max(...points.map(p=>p.x))-minX,height:Math.max(...points.map(p=>p.y))-minY};
 }
}
