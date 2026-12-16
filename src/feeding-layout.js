export function kitchenLayout(w,h,fridgeAspect){
 const height=Math.min(h-220,w*1.49),scale=height/1480,baseline=h-108,x=w-14-313*scale;
 return{character:{x,baseline,scale,left:x-512*scale,top:baseline-1510*scale},fridge:{x:-8,y:Math.max(196,h*.235),width:w*.58,height:w*.58*fridgeAspect},progress:{x:12,y:82,width:Math.min(156,w*.43),height:52}};
}
