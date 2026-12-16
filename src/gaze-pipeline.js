import Phaser from 'phaser';
// Move the sampled inner eye details with a feathered mask; surrounding face stays intact.
// This keeps the approved eye/iris artwork rather than drawing replacement cartoon eyes.
export class GazePipeline extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
 constructor(game){super({game,fragShader:`
 precision mediump float;
 uniform sampler2D uMainSampler;
 uniform vec2 uGaze;
 varying vec2 outTexCoord;
 varying vec4 outTint;
 float eye(vec2 p,vec2 c){return 1.0-smoothstep(0.25,1.0,length((p-c)/vec2(0.078,0.055)));}
 void main(){vec2 uv=outTexCoord;float m=max(eye(uv,vec2(.505,.576)),eye(uv,vec2(.762,.526)));vec4 color=texture2D(uMainSampler,uv-uGaze*vec2(.011,.007)*m);gl_FragColor=color*vec4(outTint.rgb*outTint.a,outTint.a);}
 `});}
}
export class LidPipeline extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
 constructor(game){super({game,fragShader:`
 precision mediump float;
 uniform sampler2D uMainSampler;
 uniform float uClose;
 varying vec2 outTexCoord;
 varying vec4 outTint;
 void main(){
  vec2 uv=outTexCoord;float y=uv.x<.64?(uv.y-.48)/.19:(uv.y-.425)/.18;
  float cover=1.0-smoothstep(uClose-.07,uClose+.07,y);
  vec4 color=texture2D(uMainSampler,uv)*cover;
  gl_FragColor=color*vec4(outTint.rgb*outTint.a,outTint.a);
 }
 `});}
}
