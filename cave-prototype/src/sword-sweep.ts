import * as T from 'three';

// The bands share the sword's shoulder pivot. Reveal them from the raised
// blade down to the ground, then let the tail catch up during recovery.
export function swordSweep(parent:T.Object3D,radius:number,backswing:number,followThrough:number) {
  const steps=48;
  const bands=[
    {inner:34,outer:40,color:0x74e9ff,opacity:.54},
    {inner:40,outer:42,color:0x205689,opacity:.82},
    {inner:42,outer:44,color:0xfffce1,opacity:1}
  ].map(({inner,outer,color,opacity})=>{
    const geo=new T.RingGeometry(inner/22,outer/22,steps,1,
      Math.PI/2+followThrough-.09,backswing-followThrough);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
      color,transparent:true,side:T.DoubleSide,depthWrite:false
    }));
    mesh.position.set(1/22,17/22,.055);
    mesh.scale.setScalar(radius/44);
    parent.add(mesh);
    return {mesh,opacity};
  });
  return (cut:number,tail:number)=>{
    const start=Math.round((1-cut)*steps),end=Math.round((1-tail)*steps);
    bands.forEach(({mesh,opacity})=>{
      mesh.visible=end>start;
      mesh.geometry.setDrawRange(start*6,(end-start)*6);
      mesh.material.opacity=opacity*(1-tail);
    });
  };
}
