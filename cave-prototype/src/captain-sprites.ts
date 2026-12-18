import * as T from 'three';
import type { pixelRig } from './forest-enemies.ts';
import { CAPTAIN_SIZE } from './captain.ts';
import { palette } from './pixel-palette.ts';

// Atlas coordinates (top-left, width, height), then size and pivot in the
// rig's 22 px/tile space.
const parts={
  head:  [4,10,416,404,26,25,14.5,20],
  coat:  [443,16,372,403,22,20,11,16.5],
  sleeve:[831,125,423,173,12,5.5,1.5,2.7],
  peg:   [117,430,184,394,6,10,3,0],
  boot:  [483,432,264,392,8,10,3.2,0],
  bird:  [860,429,384,403,18,18,11,7],
  sabre: [130,838,150,416,11,32,3,26],
  pistol:[412,926,417,253,17,10,2.3,7.4],
  bomb:  [910,842,310,382,11,14,4.4,9.5],
} as const;

type Part=keyof typeof parts;
export const MACAW_SIZE=1.65;
const cell=72; // Space for the 64 px blade plus transparent gutters.
const colors=Array.from('kdmMhwvBbDcgypnsRreotiTal',key=>{
  const rgb=parseInt(palette[key].slice(1),16);
  return [rgb>>16,(rgb>>8)&255,rgb&255];
});

// Restore the bright accents lost when shrinking the art and restrict all
// interior shading to the heroes' palette. Reserve dark ink for the contour.
function spriteInk(pixels:ImageData) {
  const {data,width}=pixels,stride=width*4;
  const brighten=(v:number)=>Math.max(0,Math.min(255,v*1.56-16));
  for(let a=3;a<data.length;a+=4)data[a]=data[a]<128?0:255;
  for(let a=3;a<data.length;a+=4) {
    if(!data[a])continue;
    if(!data[a-4] || !data[a+4] || !data[a-stride] || !data[a+stride]) {
      data.set(colors[0],a-3);
      continue;
    }
    const r=brighten(data[a-3]),g=brighten(data[a-2]),b=brighten(data[a-1]);
    let best=colors[0],distance=Infinity;
    for(const color of colors) {
      const d=(r-color[0])**2+(g-color[1])**2+(b-color[2])**2;
      if(d<distance) {distance=d;best=color;}
    }
    data.set(best,a-3);
  }
}

// Resolve the sheet once in sprite space so the pixels stay fixed to
// each piece as it moves and rotates.
function pixelSheet() {
  const regions=new Map<Part,{x:number;y:number;w:number;h:number}>();
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=3*cell;
  const ctx=sheet.getContext('2d')!;
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;
  for(const [i,name] of (Object.keys(parts) as Part[]).entries()) {
    const scale=name==='bird'?MACAW_SIZE:CAPTAIN_SIZE;
    const [,,,,width,height]=parts[name];
    regions.set(name,{x:i%3*cell+2,y:Math.floor(i/3)*cell+2,
      w:Math.round(width*scale),h:Math.round(height*scale)});
  }
  new T.ImageLoader().load(new URL('./assets/emberdeep/black-gale.png',import.meta.url).href,image=>{
    ctx.imageSmoothingQuality='high';
    for(const [name,{x,y,w,h}] of regions) {
      const [left,top,width,height]=parts[name];
      ctx.drawImage(image,left,top,width,height,x,y,w,h);
    }
    const pixels=ctx.getImageData(0,0,sheet.width,sheet.height);
    spriteInk(pixels);
    ctx.putImageData(pixels,0,0);
    map.needsUpdate=true;
  });
  return {map,regions};
}

let atlas:ReturnType<typeof pixelSheet>|undefined;
export function captainSprites({body,materials}:ReturnType<typeof pixelRig>) {
  const {map,regions}=atlas??=pixelSheet();
  return (name:Part,x:number,y:number,z:number)=>{
    const [,,,,width,height,px,py]=parts[name];
    const rect=regions.get(name)!;
    const geo=new T.PlaneGeometry(width/22,height/22);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)
      uv.setXY(i,(rect.x+rect.w*uv.getX(i))/map.image.width,1-(rect.y+rect.h*(1-uv.getY(i)))/map.image.height);
    geo.translate((width/2-px)/22,(py-height/2)/22,0);
    const material=new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide});
    materials.push(material);
    const mesh=new T.Mesh(geo,material);
    mesh.position.set(x/22,y/22,z);
    body.add(mesh);
    return mesh;
  };
}

export type CaptainSprites=ReturnType<typeof captainSprites>;
