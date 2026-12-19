import * as T from 'three';
import {palette} from './pixel-palette.ts';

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
