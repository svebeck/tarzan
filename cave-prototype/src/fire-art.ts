import * as T from 'three';
import {glow} from './art.ts';
import {pixelMap,spritePart} from './pixel-sheet.ts';
import {ART_PIXELS as px} from './render-scale.ts';

// Width of the fuel bed and typical height of the tallest flame, in art pixels.
// Keep the two camp sizes in the same frame so the fire never leaves the logs.
const sizes={torch:[9,12],brazier:[14,16],camp:[14,14],rested:[21,24],
  burn:[31,29],crate:[21,21],oil:[16,16]} as const;
type Fire=keyof typeof sizes;
const count=24,turn=2*Math.PI;
const ramp=['','#bf2016','#ee3810','#ff640b','#ff9812','#ffd333','#fff181','#fffde3'];
const sheets=new Map<Fire,T.CanvasTexture>();
export function sharedFireMap(map:T.Texture){
  return map.userData.fireSheet===true;
}

// Build a repeating cel strip once. Overlap the hottest pixels of each
// tongue instead of drawing orange seams across the white core.
export function flamePixels(kind:Fire,frame:number){
  const [width,height]=sizes[kind],small=width<16;
  const compact=small && kind!=='camp';
  const w=kind==='oil'?16:compact?24:36,h=kind==='oil'?26:compact?36:54;
  const pixels=new Uint8Array(w*h),t=turn*frame/count;
  function paint(x:number,y:number,tone:number){
    if(x<0 || x>=w || y<0 || y>=h)return;
    const i=x+y*w;
    pixels[i]=Math.max(pixels[i],tone);
  }
  function tongue(offset:number,breadth:number,length:number,phase:number,speed:number){
    const cycle=t*speed+phase;
    const tall=height*length*(.95+.16*Math.sin(cycle)+.08*Math.sin(t*5+phase));
    const radius=width*breadth;
    for(let y=0;y<tall;y++){
      const v=y/tall;
      // Waves travel up the flame. New forks grow from a fixed bed of coals.
      const wave=Math.sin(y*.46-cycle);
      const bend=wave*.09+Math.sin(y*.22-t*2+phase)*.13;
      const center=w/2+width*(offset*(1-v*.29)+bend*v);
      const half=Math.max(.65,radius*(1-v*v)*(.77+.21*Math.sin(6*v)+.22*wave));
      for(let x=Math.floor(center-half);x<center+half;x++){
        const d=Math.abs(x+.5-center)/half;
        if(d>1)continue;
        const heat=.95-.61*v-.7*d*d-.14*wave-(y===0 ? .34 : 0);
        paint(x,y,Math.max(1,Math.min(7,Math.ceil(heat*7))));
      }
    }
  }
  const wrap=kind==='burn' || kind==='crate';
  tongue(-.33,.18,wrap?1:.64,.9,3);
  tongue(.33,.18,wrap ? .94 : .72,3.8,2);
  tongue(-.11,.25,wrap ? .58 : 1,1.3,2);
  tongue(.12,.23,.83,4.2,3);
  if(!small){
    tongue(-.27,.13,.42,3.3,4);
    tongue(.24,.14,.53,.2,4);
  }
  // Oil has a continuous fuel surface. Carry a low ridge of fire right
  // to the neighbouring tile, without widening the hazardous area.
  if(kind==='oil'){
    for(let x=0;x<w;x++){
      const crest=3+Math.sin(x*.65-t*3)+Math.sin(x*.37+t*2);
      for(let y=0;y<crest;y++)paint(x,y,y===0?5:y===1?4:2);
    }
  }
  for(let i=0;i<(small?3:6);i++){
    const age=(frame/count+i*.381966)%1;
    const x=Math.floor(w/2+width*((i%2?1:-1)*(.18+.21*age)+.14*Math.sin(i*7+age*7)));
    const y=Math.floor(height*(.36+age*(1.12+.32*(i%3))));
    if(age>.88)continue;
    paint(x,y,age<.45?6:age<.7?4:2);
    if(age<.58)paint(x,y-1,3);
  }
  return {pixels,w,h};
}

function sheet(kind:Fire){
  const cached=sheets.get(kind);
  if(cached)return cached;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;
  for(let f=0;f<count;f++){
    const {w,h,pixels}=flamePixels(kind,f);
    if(!f){canvas.width=w*count;canvas.height=h;}
    for(let i=0;i<pixels.length;i++)if(pixels[i]){
      ctx.fillStyle=ramp[pixels[i]];
      ctx.fillRect(f*w+i%w,h-1-Math.floor(i/w),1,1);
    }
  }
  const map=new T.CanvasTexture(canvas);
  pixelMap(map);
  map.userData.fireSheet=true;
  sheets.set(kind,map);
  return map;
}

export function fireFrame(time:number,seed:number){
  const tick=Math.floor(time*15)+Math.floor(seed*37.31);
  return (tick%count+count)%count;
}

export function oilFlame(ctx:CanvasRenderingContext2D,x:number,y:number,time:number,seed:number){
  const atlas=sheet('oil').image;
  const w=atlas.width/count,h=atlas.height;
  ctx.drawImage(atlas,fireFrame(time,seed)*w,0,w,h,x,ctx.canvas.height-y-h,w,h);
}

export function flameSprite(kind:Exclude<Fire,'oil'|'rested'>){
  const map=sheet(kind);
  const height=map.image.height/px,width=map.image.width/count/px;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height).translate(0,height/2,0),
    new T.MeshBasicMaterial({map,alphaTest:.5}));
  const uv=mesh.geometry.getAttribute('uv');
  let last=-1;
  return {mesh,update(time:number,seed:number,rested=false){
    if(kind==='camp')mesh.material.map=rested?sheet('rested'):map;
    const f=fireFrame(time,seed);
    if(f===last)return;
    last=f;
    for(let i=0;i<4;i++)uv.setX(i,(f+i%2)/count);
    uv.needsUpdate=true;
  }};
}

export function flicker(time:number,seed:number){
  return .88+.075*Math.sin(time*8.6+seed)+.045*Math.sin(time*15.3+seed*3);
}

const hearth=[
  '....kkkk..........kkkk....',
  '...kpcBBkk......kkBCcBk...',
  '..kcycBBbbkk..kkbBBccgck..',
  '..kgbbcBBbbCCCkBBccBbbBk..',
  '...kkbBccOggggOOcBBbkkk...',
  '..kkmmkkbBCggCBbkkmmMkk...',
  '.kMhhMmkkcBCCBkkmMhhMmdk..',
  'kMmmmddkMhMkkMhhMmddmmMmk.',
  'kddkkkdmMmmdkmmmdkkkdddk..',
  '.kk...kkdddkdddddkk.kkk...',
  '........kkkkkkkkk.........'
];

export function campfire(texture:T.Texture,x:number,y:number){
  const base=spritePart([hearth,26,11,13,11]);
  base.position.set(x,y-2/px,-.22);
  const fire=flameSprite('camp');
  fire.mesh.position.set(0,7/px,.02);
  const halo=glow(texture,0xff6419,3,2.4,0,.49,.01,.6);
  base.add(halo,fire.mesh);
  let previous:boolean|undefined,ignited=-Infinity;
  return {base,update(time:number,lit:boolean){
    if(previous===false && lit)ignited=time;
    previous=lit;
    const flare=lit ? 1-T.MathUtils.smoothstep(time-ignited,0,.62) : 0;
    fire.update(time,x,lit);
    halo.material.opacity=flicker(time,x)*(lit ? .96 : .63)+.32*flare;
    halo.scale.set(lit?4.6+flare:3,lit?3.5+flare:2.4,1);
  }};
}
