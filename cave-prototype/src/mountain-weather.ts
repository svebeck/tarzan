import * as T from 'three';
import { CAVE_BACK, noise } from './art.ts';
import { HEIGHT, Material, WIDTH, type Cave } from './cave.ts';
import { CHUNK_SIZE, contour, type Vertex } from './contour.ts';
import { mountainInteriorCeiling, type MountainMouth, type MountainSettings } from './mountain-levels.ts';

function mouthInset(mouth:MountainMouth|undefined,y:number) {
  if(!mouth) return 0;
  const {edge}=mouth;
  for(let i=1;i<edge.length;i++) {
    const [high,inset]=edge[i];
    if(y>high) continue;
    const [low,previous]=edge[i-1];
    return T.MathUtils.lerp(previous,inset,T.MathUtils.clamp((y-low)/(high-low),0,1));
  }
  return edge[edge.length-1][1];
}

function mountainRockGeometry(originalRock:Uint8Array) {
  const solid=originalRock.map(material=>material===Material.Wood ? Material.Air : material);
  const faces:Vertex[][]=[],rimNormals=new Map<number,T.Vector2>();
  const vertexKey=({x,y}:Vertex)=>2*x+(2*WIDTH+1)*2*y;
  for(let y=0;y<HEIGHT-1;y+=CHUNK_SIZE) for(let x=0;x<WIDTH-1;x+=CHUNK_SIZE) {
    const section=contour(solid,WIDTH,HEIGHT,x,y,0);
    faces.push(...section.faces);
    for(const [a,b] of section.edges) {
      // The solid is to the right of each clockwise edge. Share its inset across chunks.
      for(const point of [a,b]) {
        const key=vertexKey(point),normal=rimNormals.get(key) ?? new T.Vector2();
        normal.x+=b.y-a.y;
        normal.y+=a.x-b.x;
        rimNormals.set(key,normal);
      }
    }
  }

  const positions:number[]=[],colors:number[]=[],indices:number[]=[],vertices=new Map<number,number>();
  const stone=new T.Color(0x303d48),rim=new T.Color(0x4b5a65),shade=new T.Color();
  function addVertex(point:Vertex) {
    const key=vertexKey(point),existing=vertices.get(key);
    if(existing!==undefined) return existing;
    const {x,y}=point,normal=rimNormals.get(key);
    // Break up straight skylines with a recessed, chipped rock lip.
    const inset=normal?.normalize().multiplyScalar(.07+.28*noise(x,y));
    const index=positions.length/3;
    positions.push(x+(inset?.x ?? 0),y+(inset?.y ?? 0),0);
    const seam=.11*Math.sin(y*2.7+x*.43+Math.sin(x*.71));
    shade.copy(normal ? rim : stone).multiplyScalar(.83+seam+.22*noise(x+17,y));
    colors.push(shade.r,shade.g,shade.b);
    vertices.set(key,index);
    return index;
  }
  for(const face of faces) {
    const polygon=face.map(addVertex);
    for(let i=1;i<polygon.length-1;i++) indices.push(polygon[0],polygon[i+1],polygon[i]);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  return geometry;
}

export function mountainWeather(pixelSky=false) {
  const root=new T.Group(),ridges=new T.Group(),clouds=new T.Group(),dropClouds=new T.Group();
  ridges.visible=clouds.visible=!pixelSky;
  const backingMaterial=new T.MeshBasicMaterial({vertexColors:true});
  const rockBacking=new T.Mesh(new T.BufferGeometry(),backingMaterial);
  const tunnel=new T.Mesh(new T.BufferGeometry(),backingMaterial),supports=new T.Group();
  const supportMaterials=[0x3c4b57,0x4a5861,0x55646b].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  rockBacking.position.z=CAVE_BACK-.08;
  rockBacking.renderOrder=1;
  root.add(ridges,clouds,dropClouds,rockBacking,tunnel,supports);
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
    activate(settings?:MountainSettings,originalRock?:Uint8Array) {
      root.visible=!!settings;
      drift=0;dropClouds.clear();
      rockBacking.geometry.dispose();
      rockBacking.geometry=settings && originalRock ? mountainRockGeometry(originalRock) : new T.BufferGeometry();
      const interior=settings?.interior;
      tunnel.visible=!!interior;
      for(const piece of supports.children) if(piece instanceof T.Mesh) piece.geometry.dispose();
      supports.clear();
      if(interior) {
        tunnel.geometry.dispose();
        const {left,right,floor,ceiling,leftMouth,rightMouth}=interior;
        const centerX=(left+right)*.5,centerY=(floor+ceiling)*.5;
        const width=right-left,height=ceiling-floor,columns=Math.ceil(width*2);
        const geometry=new T.PlaneGeometry(width,height,columns,Math.ceil(height*4));
        const vertices=geometry.getAttribute('position'),colors=[];
        const stone=new T.Color(0x303d48),rockEdge=new T.Color(0x536571),shade=new T.Color();
        for(let i=0;i<vertices.count;i++) {
          const x=vertices.getX(i),y=vertices.getY(i);
          const upper=T.MathUtils.smoothstep(y,0,height*.5);
          const rise=mountainInteriorCeiling(interior,x+centerX)-ceiling;
          const worldY=centerY+y+upper*(rise+.22*Math.sin(x*2.8)+.11*noise(x,12));
          // Pull the outer vertices into an uneven rock silhouette and keep the opening opaque.
          const column=i%(columns+1);
          const edgeLeft=left+mouthInset(leftMouth,worldY),edgeRight=right-mouthInset(rightMouth,worldY);
          const worldX=T.MathUtils.lerp(edgeLeft,edgeRight,column/columns);
          vertices.setXYZ(i,worldX-centerX,worldY-centerY,0);
          const ridge=Math.sin(y*3.1+.64*Math.sin(x*.45));
          const rim=column===0 && leftMouth || column===columns && rightMouth;
          shade.copy(rim ? rockEdge : stone).multiplyScalar(.86+.12*ridge+.18*noise(x,y));
          colors.push(shade.r,shade.g,shade.b);
        }
        geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        tunnel.geometry=geometry;
        tunnel.position.set(centerX,centerY,CAVE_BACK-.02);
        for(const x of interior.supports ?? []) {
          const width=1.05+.45*noise(x,3),lean=(noise(x,11)-.5)*.8;
          const roof=mountainInteriorCeiling(interior,x),foot=x+lean,mid=(roof+floor)*.5;
          facet(supports,[[x-width,roof+.24],[x+width,roof+.24],[x+width*.48,mid+.34],
            [foot+width*.76,floor+.72],[foot+width*.88,floor],[foot-width,floor],
            [foot-width*.62,mid-.60],[x-width*.61,roof-.88]],CAVE_BACK+.025,supportMaterials[0]);
          facet(supports,[[x+.06,roof+.24],[x+width,roof+.24],[x+width*.48,mid+.34],
            [foot+width*.76,floor+.72],[foot+.1,floor],[x-width*.18,mid-.48]],CAVE_BACK+.04,supportMaterials[1]);
          facet(supports,[[x+.06,roof+.24],[x+width*.50,roof+.24],[x+width*.20,roof-1.6],
            [x-width*.18,mid-.48]],CAVE_BACK+.055,supportMaterials[2]);
        }
      }
      for(const {left,right,bottom,kind} of settings?.drops ?? []) if(kind==='cloud') {
        const span=Math.min(right,WIDTH+12)-left,clusters=Math.ceil(span/24),width=span/clusters;
        for(let i=0;i<clusters;i++) {
          const center=left+(i+.5)*width;
          const lift=clusters>1 ? (noise(i,62)-.4)*2.1 : 0;
          for(const [x,y,z,extra,height] of [[-.7,2.1,2.2,4,5],[.6,1.05,2.4,6,6],[0,-1.2,2.6,7,8]]) {
            const cloud=new T.Sprite(dropFog);
            cloud.position.set(center+x,bottom+y+lift,z);
            cloud.scale.set(width+extra,height,1);
            dropClouds.add(cloud);
          }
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
