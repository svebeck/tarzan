// Reproduce the former image conversion for the left side of the A/B demo only.
import * as T from 'three';
import {palette} from '../../src/pixel-palette.ts';

const regions:Record<string,number[]>={
  grizzly:[24,28,374,354],hump:[421,26,431,345],paw:[940,20,260,367],
  smallMask:[848,437,384,320],smallShell:[31,808,359,396]
};

export function applyConvertedArt(group:T.Group,image:HTMLImageElement){
  group.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh) || !Object.hasOwn(regions,mesh.name)) return;
    const spider=mesh.name.startsWith('small');
    const ink=Array.from(spider?'kvdumMUQhWpswRreO':'kdvbBcsgynhpwRre',key=>
      [1,3,5].map(i=>parseInt(palette[key].slice(i,i+2),16)));
    const canvas=document.createElement('canvas');
    const {width,height}=mesh.material.map.image;
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d')!;
    ctx.imageSmoothingQuality='high';
    const [x,y,w,h]=regions[mesh.name];
    ctx.drawImage(image,x,y,w,h,0,0,width,height);
    const pixels=ctx.getImageData(-1,-1,width+2,height+2),data=pixels.data;
    const stride=pixels.width*4;
    for(let i=3;i<data.length;i+=4)data[i]=data[i]<128?0:255;
    for(let i=3;i<data.length;i+=4){
      if(!data[i])continue;
      let color=ink[0];
      if(data[i-4] && data[i+4] && data[i-stride] && data[i+stride]){
        const sample=[-3,-2,-1].map(offset=>T.MathUtils.clamp(data[i+offset]*(spider?1.46:1.45)-(spider?4:6),0,255));
        const distance=(c:number[])=>c.reduce((sum,n,j)=>sum+(n-sample[j])**2,0);
        color=ink.reduce((a,b)=>distance(a)<=distance(b)?a:b);
      }
      data.set(color,i-3);
    }
    ctx.putImageData(pixels,-1,-1);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.magFilter=map.minFilter=T.NearestFilter;
    map.generateMipmaps=false;
    mesh.material.map=map;
  });
}
