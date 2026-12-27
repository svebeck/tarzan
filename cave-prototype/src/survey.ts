import type {Cave} from './cave.ts';
import {Material} from './generator.ts';
import {depth} from './world-depth.ts';

export const mapGlowcap=245,mapAcid=246,mapQuicksand=247,mapSpore=248,mapEye=249;
export const mapShell=250,mapMaw=251;
export const mapWater=240,mapLava=241,mapAir=242,mapMarsh=243,mapMud=244;
const rays=Array.from({length:112},(_,i)=>({x:Math.cos(i*Math.PI/56),y:Math.sin(i*Math.PI/56)}));

// Trace to the first visible surface. Only Expedition's echo scans through rock.
export function surveyTiles(cave:Cave,p:{x:number;y:number},echo:boolean,
  record:(x:number,y:number,cell:number)=>void){
  const {width,height,solid,water,lava,swamp}=cave;
  for(const ray of rays)for(let d=0;d<=(echo ? 17 : 12);d+=.65){
    const x=Math.floor(p.x+ray.x*d),y=Math.floor(p.y+ray.y*d);
    if(x<0 || y<0 || x>=width || y>=height)break;
    const i=x+y*width;
    record(x,y,solid[i] || (lava[i]>.1 ? mapLava : water[i]<=.1 ? mapAir :
      swamp[i]<=.1 ? mapWater : y<depth ? mapMud : mapMarsh));
    if(solid[i] && (!echo || solid[i]===Material.Bedrock))break;
  }
}
