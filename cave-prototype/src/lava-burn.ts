import * as T from 'three';
import { glow } from './art.ts';

export function lavaBurnEffect(texture:T.Texture) {
  const group=new T.Group();
  group.visible=false;

  const tongue=new T.Shape();
  tongue.moveTo(-.38,0);
  tongue.lineTo(-.48,.29);
  tongue.lineTo(-.27,.62);
  tongue.lineTo(-.17,.48);
  tongue.lineTo(.18,1);
  tongue.lineTo(.26,.65);
  tongue.lineTo(.46,.29);
  tongue.lineTo(.30,0);
  tongue.closePath();
  const flameMaterial=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
  const flames=new T.InstancedMesh(new T.ShapeGeometry(tongue),flameMaterial,8);
  flames.frustumCulled=false;
  const outer=new T.Color(0xf5501a),inner=new T.Color(0xffcc66);
  for(let i=0;i<flames.count;i++) flames.setColorAt(i,i%2 ? inner : outer);
  const light=glow(texture,0xff6826,2.4,2.25,0,.1,-.28,.6);

  const emberMaterial=new T.MeshBasicMaterial({color:0xffa245,transparent:true,depthWrite:false});
  const embers=new T.InstancedMesh(new T.OctahedronGeometry(1),emberMaterial,12);
  embers.frustumCulled=false;
  const smoke=Array.from({length:3},()=>new T.Sprite(new T.SpriteMaterial({
    map:texture,color:0x252229,transparent:true,depthWrite:false
  })));
  group.add(...smoke,light,flames,embers);
  const matrix=new T.Matrix4(),scale=new T.Vector3();

  return {group,dispose() {
    group.removeFromParent();
    for(const mesh of [flames,embers]) {
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    light.material.dispose();
    for(const puff of smoke) puff.material.dispose();
  },update(t:number|null,x:number,y:number,liveTime?:number) {
    group.visible=t!==null || liveTime!==undefined;
    if(!group.visible) return;
    t=t ?? .29;
    const flamePhase=liveTime===undefined ? t*46 : liveTime*23;
    group.position.set(x,y,1.32);
    const heat=(.62+.38*T.MathUtils.smoothstep(t,0,.15))*(1-T.MathUtils.smoothstep(t,.34,.77));
    flameMaterial.opacity=heat;
    light.material.opacity=.62*heat;
    for(let i=0;i<4;i++) {
      const flicker=Math.sin(flamePhase+i*2.7),height=(.95+i%2*.34+flicker*.18)*(.6+.58*heat);
      const baseX=(i-1.5)*.23+flicker*.05,baseY=-.65+(i%2)*.21+t*.31;
      matrix.makeRotationZ(flicker*.21).scale(scale.set(.49,height,1)).setPosition(baseX,baseY,.012*i);
      flames.setMatrixAt(i*2,matrix);
      matrix.makeRotationZ(flicker*.19).scale(scale.set(.28,height*.69,1)).setPosition(baseX,baseY,.012*i+.01);
      flames.setMatrixAt(i*2+1,matrix);
    }
    flames.instanceMatrix.needsUpdate=true;

    emberMaterial.opacity=(1-t)*.96;
    for(let i=0;i<embers.count;i++) {
      const age=liveTime===undefined ? t*(.65+(i%4)*.26) : (liveTime*(.73+i%4*.18)+i/embers.count)%1;
      const size=(.026+(i%3)*.016)*(1-t*.58);
      const ex=Math.sin(i*2.4)*(.16+age*.64),ey=-.49+(i%4)*.21+age*1.72;
      matrix.makeRotationZ(i+t*2).scale(scale.set(size,size*1.7,size)).setPosition(ex,ey,.2);
      embers.setMatrixAt(i,matrix);
    }
    embers.instanceMatrix.needsUpdate=true;

    const soot=T.MathUtils.smoothstep(t,.25,.68);
    smoke.forEach((puff,i)=>{
      puff.position.set((i-1)*(.18+t*.29),.23+t*(.65+i*.23),-.09);
      puff.scale.setScalar(.52+t*(.38+i*.19));
      puff.material.opacity=soot*.6;
    });
  }};
}
