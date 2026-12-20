// Pointer identity and a movement threshold keep taps, drags and cancellations distinct.
export class FoodGesture{
 start(pointer,id,x,y){if(this.active)return false;this.active={pointer,id,x,y,moved:false};return true;}
 move(pointer,x,y){const a=this.active;if(!a||a.pointer!==pointer)return null;if(Math.hypot(x-a.x,y-a.y)>10)a.moved=true;return a;}
 end(pointer){const a=this.active;if(!a||a.pointer!==pointer)return null;this.active=null;return a;}
 cancel(){const a=this.active;this.active=null;return a;}
}
