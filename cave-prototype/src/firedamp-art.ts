import * as T from 'three';
import type {Firedamp} from './firedamp.ts';
import {ART_PIXELS,CAMERA_DISTANCE,CAMERA_LIFT} from './render-scale.ts';

// Draw only the occupied air. Neighbour masks feather exposed edges, while
// pocket-relative coordinates keep the flow continuous across tile boundaries
// and through Goldshaft's world-row shifts.
export function firedampView(){
  const geometry=new T.PlaneGeometry(1,1);
  const capacity=512;
  function channel(name:string){
    const data=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    geometry.setAttribute(name,data.setUsage(T.DynamicDrawUsage));
    return data;
  }
  const cell=channel('cell'),sides=channel('sides'),corners=channel('corners');
  const clock={value:0};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock},defines:{PIXELS:ART_PIXELS.toFixed(1)},
    vertexShader:/* glsl */`
      attribute vec4 cell, sides, corners;
      varying vec4 pocket, edges, tips;
      varying vec2 tile;
      void main(){
        pocket=cell;
        edges=sides;
        tips=corners;
        tile=uv;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:/* glsl */`
      uniform float clock;
      varying vec4 pocket, edges, tips;
      varying vec2 tile;
      vec2 hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.xx+q.yz)*q.zy);
      }
      vec2 noiseAt(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 uv=(floor(tile*PIXELS)+.5)/PIXELS;
        vec2 p=pocket.xy+uv-.5;
        // Distance to the closest free edge or concave corner.
        vec4 d=vec4(uv,1.-uv);
        vec4 gap=d+edges;
        vec4 r=d*d;
        vec4 corner=r.xxzz+r.ywyw+tips;
        float rim=min(min(gap.x,gap.z),min(gap.y,gap.w));
        rim=min(rim,sqrt(min(min(corner.x,corner.y),min(corner.z,corner.w))));

        float fuse=pocket.w;
        float heat=fuse>0. ? 1.-smoothstep(.0,1.45,fuse) : 0.;
        float t=clock+.38*heat;
        vec2 q=p+vec2(pocket.z,0.);
        // Broad rising billows carry smaller, slower shearing wisps.
        vec2 drift=noiseAt(q*vec2(.51,.68)-vec2(.16,.27)*t)-.5;
        vec2 flow=q*vec2(.84,1.32)+1.45*drift-vec2(-.14,.36)*t;
        vec2 folds=noiseAt(flow);
        vec2 detail=noiseAt(flow*2.35+folds*1.65+vec2(.38,-.16)*t);
        float plume=.47*folds.x+.25*detail.x+.28*(drift.y+.5);
        float eddy=noiseAt(flow*4.8+1.6*detail-vec2(.26,.18)*t).x-.5;
        float wisp=1.-smoothstep(.0,.13,abs(folds.y+.32*detail.y+.12*eddy-.67));
        float body=plume+.10*eddy+.17*wisp+.045*p.y-.32*(1.-smoothstep(.0,.86,rim));
        float fog=smoothstep(.12,.95,body)*smoothstep(.0,.46,rim);
        float band=floor(fog*8.+.5)/8.;
        float light=band*.7+.30*wisp;
        vec3 gas=mix(vec3(.016,.16,.069),vec3(.48,1.,.24),light);
        if(fuse>0.){
          float flame=smoothstep(.05,.46,heat+.24*detail.y-.065*length(p));
          gas=mix(gas,mix(vec3(.78,.087,.012),vec3(1.,.86,.24),light),.54+.46*flame);
        }
        gl_FragColor=vec4(gas,(.28*fog+.34*band)*(1.+.35*heat));
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.renderOrder=2;
  const transform=new T.Matrix4(),z=.94;
  return {mesh,update(gas:Firedamp,x:number,y:number,time:number){
    clock.value=time;
    const w=gas.width;
    let n=0;
    for(const p of gas.pockets){
      if(Math.abs(p.x-x)>35 || Math.abs(p.y-y)>22 || p.front.length)continue;
      const cells=p.cells;
      for(const i of cells){
        if(n===capacity)break;
        const px=i%w+.5,py=Math.floor(i/w)+.5;
        mesh.setMatrixAt(n,transform.makeTranslation(px,py+z*CAMERA_LIFT/CAMERA_DISTANCE,z));
        cell.setXYZW(n,px-p.x,py-p.y,p.id%97,p.fuse);
        sides.setXYZW(n,+cells.has(i-1),+cells.has(i-w),+cells.has(i+1),+cells.has(i+w));
        corners.setXYZW(n,+cells.has(i-1-w),+cells.has(i-1+w),+cells.has(i+1-w),+cells.has(i+1+w));
        n++;
      }
    }
    mesh.count=n;
    if(n){
      mesh.instanceMatrix.needsUpdate=true;
      cell.needsUpdate=sides.needsUpdate=corners.needsUpdate=true;
    }
  }};
}
