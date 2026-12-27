import * as T from 'three';
import {palette} from './pixel-palette.ts';
import {ART_PIXELS,CAMERA_DISTANCE,CAMERA_LIFT} from './render-scale.ts';

type Rows=readonly string[];
// Rows are the final pixels. Size and pivot are in the rig's local 22 px/tile
// space, so redrawing a boss at a larger resolution leaves its joints intact.
export type SpritePart=readonly [Rows,number,number,number,number];

export function pixelMap(map:T.Texture) {
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;
  return map;
}

export function pixels(rows:Rows) {
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(...rows.map(row=>row.length));
  canvas.height=rows.length;
  const ctx=canvas.getContext('2d')!;
  rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if(key!=='.') {
      ctx.fillStyle=palette[key];
      ctx.fillRect(x,y,1,1);
    }
  }));
  return canvas;
}

export function spriteMap(rows:Rows) {
  return pixelMap(new T.CanvasTexture(pixels(rows)));
}

// Keep the middle of a native-size cutout registered to the pixel grid as
// its parent leans or breathes. An odd-sized face centers on a pixel, an
// even-sized one between pixels. Only the draw matrix changes, never the
// pivots, child attachments, physics or subsequent world-space queries.
export function alignActorSprites(actor:T.Object3D) {
  actor.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh) || !(mesh.geometry instanceof T.PlaneGeometry) ||
       !(mesh.material instanceof T.MeshBasicMaterial) || !mesh.material.alphaTest ||
       mesh.material.map?.magFilter!==T.NearestFilter)return;
    const {width,height,widthSegments,heightSegments}=mesh.geometry.parameters;
    const source=mesh.material.map.image;
    // Thin articulated strips (legs, cuffs, etc.) share their joint's motion.
    if(widthSegments!==1 || heightSegments!==1 || Math.min(source.width,source.height)<8)return;
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
    const center=mesh.geometry.boundingSphere!.center;
    let x=0,y=0;
    mesh.onBeforeRender=()=>{
      const m=mesh.matrixWorld.elements;
      x=m[12];y=m[13];
      const image=mesh.material.map?.image;
      // Leave stretched limbs, partial UVs and scaled bosses on the rig's
      // shared grid. Their endpoints must follow the animation exactly.
      if(!image || Math.abs(Math.hypot(m[0],m[1])*width*ART_PIXELS-image.width)>.01 ||
         Math.abs(Math.hypot(m[4],m[5])*height*ART_PIXELS-image.height)>.01)return;
      const cx=x+m[0]*center.x+m[4]*center.y;
      const cy=y+m[1]*center.x+m[5]*center.y-m[14]*CAMERA_LIFT/CAMERA_DISTANCE;
      const swapped=Math.abs(m[1])>Math.abs(m[0]);
      const px=cx*ART_PIXELS-(swapped ? image.height : image.width)/2;
      const py=cy*ART_PIXELS-(swapped ? image.width : image.height)/2;
      m[12]+=(Math.round(px)-px)/ART_PIXELS;
      m[13]+=(Math.round(py)-py)/ART_PIXELS;
    };
    mesh.onAfterRender=()=>{
      const m=mesh.matrixWorld.elements;
      m[12]=x;m[13]=y;
    };
  });
}

// Stack hand-drawn panels on a common pixel grid before creating the texture.
// Stationary details (moss, crystal clusters, seams) need no extra draw calls.
export function pixelLayers(...layers:readonly [Rows,number,number][]){
  const grid=Array.from({length:Math.max(...layers.map(([rows,,y])=>y+rows.length))},()=>[] as string[]);
  for(const [rows,x,y] of layers)rows.forEach((row,j)=>{
    const line=grid[y+j];
    while(line.length<x)line.push('.');
    for(let i=0;i<row.length;i++)if(row[i]!=='.')line[x+i]=row[i];
  });
  return grid.map(row=>Array.from(row,c=>c??'.').join(''));
}

export function recolor(rows:Rows,swap:Record<string,string>) {
  return rows.map(row=>row.replace(/[A-Za-z]/g,key=>swap[key]??key));
}

// Textures are shared. Damage flashes and fades need a material per actor.
const textures=new WeakMap<Rows,T.Texture>();
export function spritePart([rows,width,height,px,py]:SpritePart) {
  let map=textures.get(rows);
  if(!map) {
    map=spriteMap(rows);
    textures.set(rows,map);
  }
  const geo=new T.PlaneGeometry(width/22,height/22);
  geo.translate((width/2-px)/22,(py-height/2)/22,0);
  return new T.Mesh(geo,new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide}));
}
