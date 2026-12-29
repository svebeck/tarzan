import * as T from 'three';
import { LIQUID_FRONT } from './art.ts';
import type { Cave } from './cave.ts';
import { waterCrossing, type FluidSurface } from './fluid-surface.ts';

const MAX_BUBBLES=18;

export class WaterBubbles {
  readonly mesh=new T.InstancedMesh(new T.RingGeometry(.70,1,13),
    new T.MeshBasicMaterial({color:0xbce9e7,side:T.DoubleSide,transparent:true,opacity:.76,depthWrite:false}),MAX_BUBBLES);
  private readonly matrix=new T.Matrix4();
  private readonly bubbles:{x:number;y:number;age:number;life:number;radius:number;speed:number;phase:number}[]=[];

  constructor() {
    this.mesh.count=0;
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=5;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }

  emit(x:number,y:number,vent=false) {
    const count=Math.random()<.54 ? 2 : 1;
    for(let i=0;i<count && this.bubbles.length<MAX_BUBBLES;i++) {
      this.bubbles.push({x:x+(Math.random()-.5)*.11,y:y-i*.075,age:0,life:vent?3.5:1.04+Math.random()*.73,
        radius:(vent ? .085 : .034)+Math.random()*.034,speed:(vent?1.9:.65)+Math.random()*.58,phase:Math.random()*Math.PI*2});
    }
  }

  update(dt:number,cave:Cave,surfaces:readonly FluidSurface[]) {
    this.mesh.count=0;
    for(let i=this.bubbles.length-1;i>=0;i--) {
      const bubble=this.bubbles[i];
      const before={x:bubble.x+Math.sin(bubble.phase+bubble.age*6)*.055,y:bubble.y};
      bubble.age+=dt;
      bubble.y+=bubble.speed*dt;
      const x=bubble.x+Math.sin(bubble.phase+bubble.age*6)*.055;
      const t=bubble.age/bubble.life;
      const radius=bubble.radius*(.75+.48*t)*Math.min(1,(1-t)*5);
      if(t>=1 || !cave.isWaterAt(x,bubble.y+radius) ||
          waterCrossing(surfaces,before,{x,y:bubble.y+radius})?.entering===false) {
        this.bubbles.splice(i,1);
        continue;
      }
      this.matrix.makeScale(radius,radius*1.12,1).setPosition(x,bubble.y,LIQUID_FRONT+.025);
      this.mesh.setMatrixAt(this.mesh.count++,this.matrix);
    }
    this.mesh.visible=this.mesh.count>0;
    if(this.mesh.visible) this.mesh.instanceMatrix.needsUpdate=true;
  }

  clear() {
    this.bubbles.length=0;
    this.mesh.count=0;
  }
}
