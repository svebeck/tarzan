import * as T from 'three';
import type { FallingIcicle } from './icicles.ts';

export function icicleArt() {
  const root=new T.Group();
  const geometry=new T.BufferGeometry();
  const positions:number[]=[],colors:number[]=[];
  const palette=[0xc0e9fb,0x82bdde,0x578daf,0x659ebf,0x9dd4ec,0xe3f6ff].map(color=>new T.Color(color));
  const ring=(y:number,radius:number,offset:number)=>Array.from({length:6},(_,i)=>{
    const angle=Math.PI*i/3;
    return [offset+radius*Math.cos(angle),y,radius*Math.sin(angle)];
  });
  const base=ring(.025,.16,0),shoulder=ring(-.19,.21,-.027),knee=ring(-.62,.105,.025);
  const tip=[.055,-1,.012];
  for(let i=0;i<6;i++) {
    const next=(i+1)%6,{r,g,b}=palette[i];
    for(const vertex of [base[i],shoulder[i],base[next],base[next],shoulder[i],shoulder[next],
      shoulder[i],knee[i],shoulder[next],shoulder[next],knee[i],knee[next],knee[i],tip,knee[next]]) {
      positions.push(...vertex);
      colors.push(r,g,b);
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43,
    emissive:0x5ca7cc,emissiveIntensity:.13,flatShading:true});
  const part=new T.Object3D(),white=new T.Color(0xffffff),blue=new T.Color(0x9ed6fa),tint=new T.Color();
  let mesh:T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
  root.visible=false;
  return {root,update(icicles:readonly FallingIcicle[],time:number,alpha:number) {
    root.visible=icicles.length>0;
    if(!root.visible) return;
    if(!mesh || mesh.instanceMatrix.count<icicles.length) {
      if(mesh) {root.remove(mesh);mesh.dispose();}
      mesh=new T.InstancedMesh(geometry,material,icicles.length);
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(mesh);
    }
    let count=0;
    for(const icicle of icicles) {
      if(icicle.state==='shattered') continue;
      const {x,y,previousY,length,warning}=icicle;
      const shake=Math.sin(time*66+x);
      part.position.set(x+shake*.038*warning,T.MathUtils.lerp(previousY,y,alpha),.86);
      part.rotation.set(0,x*.55,shake*.12*warning);
      part.scale.set(.65*length,length,.65*length);
      part.updateMatrix();
      mesh.setMatrixAt(count,part.matrix);
      mesh.setColorAt(count++,tint.lerpColors(white,blue,warning*(.55+.45*shake)));
    }
    mesh.count=count;
    if(count) {
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
  }};
}
