import * as T from 'three';
import {palette} from './pixel-palette.ts';

// Source rectangle, displayed size and pivot (top-left origin), in sprite pixels.
export type SpritePart=readonly [number,number,number,number,number,number,number,number];

function rgb(key:string){
  const value=parseInt(palette[key].slice(1),16);
  return [value>>16,(value>>8)&255,value&255];
}

// Quantize before applying costume swaps so highlights, leather and the
// one-pixel silhouette stay consistent across outfits.
export function spriteInk(keys:string,gain:number,bias:number,swap:Record<string,string>={}){
  const colors=Array.from(keys,key=>({source:rgb(key),target:rgb(swap[key]??key)}));
  const brighten=(v:number)=>Math.max(0,Math.min(255,v*gain+bias));
  return ({data,width}:ImageData)=>{
    const stride=width*4;
    for(let a=3;a<data.length;a+=4)data[a]=data[a]<128?0:255;
    for(let a=3;a<data.length;a+=4){
      if(!data[a])continue;
      if(!data[a-4] || !data[a+4] || !data[a-stride] || !data[a+stride]){
        data.set(colors[0].target,a-3);
        continue;
      }
      const r=brighten(data[a-3]),g=brighten(data[a-2]),b=brighten(data[a-1]);
      let best=colors[0],distance=Infinity;
      for(const color of colors){
        const [red,green,blue]=color.source;
        const d=(r-red)**2+(g-green)**2+(b-blue)**2;
        if(d<distance){distance=d;best=color;}
      }
      data.set(best.target,a-3);
    }
  };
}

// A single texture per sheet. Gutters keep neighbouring pieces out of
// the edge test and the UVs stay attached to each animated limb.
export function pixelSheet<K extends string>(
  url:string,parts:Record<K,SpritePart>,scale:(name:K)=>number,ink:(name:K)=>(pixels:ImageData)=>void
){
  const names=Object.keys(parts) as K[];
  const columns=Math.ceil(Math.sqrt(names.length));
  const cell=4+Math.max(...names.map(name=>Math.round(Math.max(parts[name][4],parts[name][5])*scale(name))));
  const sheet=document.createElement('canvas');
  sheet.width=columns*cell;
  sheet.height=Math.ceil(names.length/columns)*cell;
  const ctx=sheet.getContext('2d')!;
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;
  const regions=new Map<K,{x:number;y:number;w:number;h:number}>();
  names.forEach((name,i)=>{
    const [,,,,width,height]=parts[name];
    regions.set(name,{x:i%columns*cell+2,y:Math.floor(i/columns)*cell+2,
      w:Math.round(width*scale(name)),h:Math.round(height*scale(name))});
  });
  const ready=new T.ImageLoader().loadAsync(url).then(image=>{
    ctx.imageSmoothingQuality='high';
    for(const [name,{x,y,w,h}] of regions){
      const [left,top,width,height]=parts[name];
      ctx.drawImage(image,left,top,width,height,x,y,w,h);
      const pixels=ctx.getImageData(x-1,y-1,w+2,h+2);
      ink(name)(pixels);
      ctx.putImageData(pixels,x-1,y-1);
    }
    map.needsUpdate=true;
  });
  function part(name:K){
    const [,,,,width,height,px,py]=parts[name];
    const rect=regions.get(name)!;
    const geo=new T.PlaneGeometry(width/22,height/22);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)
      uv.setXY(i,(rect.x+rect.w*uv.getX(i))/sheet.width,1-(rect.y+rect.h*(1-uv.getY(i)))/sheet.height);
    geo.translate((width/2-px)/22,(py-height/2)/22,0);
    return new T.Mesh(geo,new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide}));
  }
  return {part,ready};
}
