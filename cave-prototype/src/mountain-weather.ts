import * as T from 'three';
import { CAVE_BACK, noise } from './art.ts';
import { HEIGHT, WIDTH, type Cave } from './cave.ts';
import type { MountainSettings } from './mountain-levels.ts';

export function mountainWeather() {
  const root=new T.Group(),ridges=new T.Group(),clouds=new T.Group(),dropClouds=new T.Group();
  const tunnel=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({vertexColors:true})),supports=new T.Group();
  const supportMaterials=[0x3c4b57,0x4a5861,0x55646b].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  root.add(ridges,clouds,dropClouds,tunnel,supports);
  root.visible=false;
  const ridgeColors=[0x8297ad,0x6d839b,0x586e87];
  const snowColors=[0xdce9f3,0xe3eef5,0xe8f2f8];
  const ridgeMaterials=ridgeColors.map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  const peakMaterials=snowColors.map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  function facet(parent:T.Group,points:[number,number][],z:number,material:T.Material) {
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const mountain=new T.Mesh(new T.ShapeGeometry(shape),material);
    mountain.position.z=z;
    parent.add(mountain);
  }
  for(let layer=0;layer<3;layer++) {
    const step=[18,21,25][layer],z=-32+8*layer;
    for(let i=-3;i<8;i++) {
      const x=i*step+layer*7,y=21+layer*2,peak=y+19+noise(i,layer)*13;
      const tip=x+step*(.36+.19*noise(i,42));
      const snowline=.61+.12*noise(i,51),snowY=y+(peak-y)*snowline;
      facet(ridges,[[x-5,y],[tip,peak],[x+step+5,y],[x+step+5,4],[x-5,4]],z,ridgeMaterials[layer]);
      facet(ridges,[[T.MathUtils.lerp(x-5,tip,snowline),snowY],[tip,peak],
        [T.MathUtils.lerp(x+step+5,tip,snowline),snowY],[tip+1.5,snowY+1.7],[tip-1.6,snowY-.8]],z+.03,peakMaterials[layer]);
    }
  }

  const mist=document.createElement('canvas');
  mist.width=192;mist.height=80;
  const brush=mist.getContext('2d')!;
  for(const [x,y,radius] of [[37,48,29],[67,40,36],[103,36,35],[132,48,28],[157,48,28]]) {
    const puff=brush.createRadialGradient(x,y,0,x,y,radius);
    puff.addColorStop(0,'rgba(255,255,255,.92)');
    puff.addColorStop(.34,'rgba(255,255,255,.67)');
    puff.addColorStop(1,'rgba(255,255,255,0)');
    brush.fillStyle=puff;
    brush.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  const fog=new T.SpriteMaterial({map:new T.CanvasTexture(mist),color:0xe6f0fa,opacity:.48,depthWrite:false,transparent:true});
  const dropFog=new T.SpriteMaterial({map:fog.map,color:0xdfecf7,depthWrite:false,transparent:true});
  for(let i=0;i<27;i++) {
    const cloud=new T.Sprite(fog);
    const offset=noise(i,17);
    cloud.position.set(i*6.2-36,23+noise(i,11)*27,-5-noise(i,31)*10);
    cloud.scale.set(12+offset*13,3.9+offset*4.8,1);
    clouds.add(cloud);
  }

  const count=190;
  const flakes=new T.InstancedMesh(new T.CircleGeometry(1,5),
    new T.MeshBasicMaterial({color:0xf1f9ff,transparent:true,opacity:.84,depthWrite:false}),count);
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  flakes.frustumCulled=false;
  root.add(flakes);
  const seeds=Array.from({length:count},(_,i)=>({x:noise(i,6),y:noise(i,11),speed:noise(i,21),size:.026+noise(i,45)*.045}));
  const skyline=new Uint8Array(WIDTH);
  const flake=new T.Object3D();
  let drift=0;
  const wrap=(value:number,min:number,span:number)=>min+T.MathUtils.euclideanModulo(value-min,span);
  return {root,
    activate(settings?:MountainSettings) {
      root.visible=!!settings;
      drift=0;dropClouds.clear();
      const interior=settings?.interior;
      tunnel.visible=!!interior;
      for(const piece of supports.children) if(piece instanceof T.Mesh) piece.geometry.dispose();
      supports.clear();
      if(interior) {
        tunnel.geometry.dispose();
        const {left,right,floor,ceiling}=interior;
        const geometry=new T.PlaneGeometry(right-left,ceiling-floor,Math.ceil((right-left)*2),12);
        const vertices=geometry.getAttribute('position'),colors=[];
        const stone=new T.Color(0x303d48),shade=new T.Color();
        for(let i=0;i<vertices.count;i++) {
          const x=vertices.getX(i),y=vertices.getY(i);
          const upper=T.MathUtils.smoothstep(y,0,(ceiling-floor)*.5);
          vertices.setY(i,y+upper*(.22*Math.sin(x*2.8)+.11*noise(x,12)));
          const ridge=Math.sin(y*3.1+.64*Math.sin(x*.45));
          shade.copy(stone).multiplyScalar(.86+.12*ridge+.18*noise(x,y));
          colors.push(shade.r,shade.g,shade.b);
        }
        geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        tunnel.geometry=geometry;
        tunnel.position.set((left+right)*.5,(floor+ceiling)*.5,CAVE_BACK-.02);
        for(const x of interior.supports ?? []) {
          const width=1.05+.45*noise(x,3),lean=(noise(x,11)-.5)*.8;
          const foot=x+lean,mid=(ceiling+floor)*.5;
          facet(supports,[[x-width,ceiling+.24],[x+width,ceiling+.24],[x+width*.48,mid+.34],
            [foot+width*.76,floor+.72],[foot+width*.88,floor],[foot-width,floor],
            [foot-width*.62,mid-.60],[x-width*.61,ceiling-.88]],CAVE_BACK+.025,supportMaterials[0]);
          facet(supports,[[x+.06,ceiling+.24],[x+width,ceiling+.24],[x+width*.48,mid+.34],
            [foot+width*.76,floor+.72],[foot+.1,floor],[x-width*.18,mid-.48]],CAVE_BACK+.04,supportMaterials[1]);
          facet(supports,[[x+.06,ceiling+.24],[x+width*.50,ceiling+.24],[x+width*.20,ceiling-1.6],
            [x-width*.18,mid-.48]],CAVE_BACK+.055,supportMaterials[2]);
        }
      }
      for(const {left,right,bottom,kind} of settings?.drops ?? []) if(kind==='cloud') {
        const width=Math.min(right,WIDTH+12)-left,center=left+width/2;
        for(const [x,y,z,extra,height] of [[-.7,2.1,2.2,4,5],[.6,1.05,2.4,6,6],[0,-1.2,2.6,7,8]]) {
          const cloud=new T.Sprite(dropFog);
          cloud.position.set(center+x,bottom+y,z);
          cloud.scale.set(width+extra,height,1);
          dropClouds.add(cloud);
        }
      }
    },
    terrainChanged(cave:Cave) {
      if(!root.visible) return;
      for(let x=0;x<WIDTH;x++) {
        let y=HEIGHT-1;
        while(y>0 && !cave.solid[x+y*WIDTH]) y--;
        skyline[x]=y;
      }
    },
    update(time:number,dt:number,wind:number,camera:T.OrthographicCamera,focusY:number) {
      if(!root.visible) return;
      const center=camera.position.x,spanX=camera.right-camera.left+8,spanY=camera.top-camera.bottom+6;
      ridges.position.x=center*.30;
      clouds.position.x=center*.54+Math.sin(time*.12)*3;
      dropClouds.position.x=Math.sin(time*.56)*.44;
      drift+=dt*(.42+.69*wind);
      flakes.count=0;
      for(const s of seeds) {
        const x=wrap(s.x*spanX+drift+Math.sin(time*1.6+s.y*14)*.23,center-spanX*.5,spanX);
        const y=wrap(s.y*spanY-time*(1.9+s.speed*1.7),focusY-spanY*.5,spanY);
        if(y<skyline[Math.floor(x)]+.65) continue;
        flake.position.set(x,y,-1.2+s.speed*3);
        flake.rotation.z=Math.atan2(-2.6,.42+.69*wind);
        flake.scale.set(s.size*(1+Math.abs(wind)*.16),s.size,s.size);
        flake.updateMatrix();
        flakes.setMatrixAt(flakes.count++,flake.matrix);
      }
      flakes.instanceMatrix.needsUpdate=true;
    },
  };
}
