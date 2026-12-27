import {Material as M} from './generator.ts';
import {foldGap,lowerWalk,type Crossing} from './mine-crossings.ts';
import type {Branch} from './mine-depths.ts';
import {seams} from './mining-requirements.ts';

// Keep the chamber mouths and the fault's two descents fixed. Only the
// mineral band inside the rock varies, so old tunnels still line up.
function shelf(depth:number,dry:number,far:number,random:(stream:number)=>number){
  const bedrock=depth>=600 && random(3)<1/3;
  const [min,max]=bedrock ? [80,140] : depth<150 ? [25,40] : depth<240 ? [35,55] :
    depth<400 ? [45,70] : [60,100];
  const width=Math.min(dry+far-1,min+Math.floor((random(5)+random(6))*.5*(max-min+1)));
  const offset=depth<150 ? .5 : .39+.22*random(4);
  const left=Math.max(1-dry,Math.min(far-width,-Math.floor(width*offset)));
  const tier=depth<150 ? 0 : depth<240 ? 1 : depth<522 ? 2 : 3;
  const mixed=depth>=400 && !bedrock;
  // A soft fracture is wide enough to dig through from either side.
  const fracture=!bedrock && random(7)<.4 ? Math.round(left*(.45+.3*random(8))) : undefined;
  return {left,right:left+width-1,width,bedrock,tier,mixed,fracture,phase:random(9)*Math.PI*2};
}

// Coordinates run towards the upper side cavern. Row zero is the first
// tile *under* the upper crossing. Leave the ore pocket at rows 12–25 intact.
export function fault(b:Branch,next:Crossing,random:(stream:number)=>number){
  const outlet=next.side*b.side*(next.turn+6);
  const dry=Math.max(34+Math.floor(random(0)*28),8-outlet);
  const far=b.start+b.width;
  const kind=Math.floor(random(1)*3);
  const name=['Crystal Rift','Broken Causeway','Frost Chimneys'][kind];
  const x=(t:number)=>b.x(t-b.start);
  return {d:b.d,side:b.side,kind,name,x,far,dry,outlet,phase:random(2)*Math.PI*2,
    railway:b.d===67 || random(10)<.48,
    shelf:shelf(b.d+8,dry,far,random),
    mouth:b.start+b.mouth,start:b.start,lip:lowerWalk-b.cache-b.rise,contoured:b.contoured};
}
export type Fault=ReturnType<typeof fault>;

export function shelfHint(f:Fault){
  if(f.shelf.bedrock)return 'Bedrock';
  if(f.shelf.mixed)return 'Mixed seams';
  const seam=seams[f.shelf.tier];
  return seam.name+' · '+seam.tool;
}

function carveShelf(f:Fault,t:number,put:(t:number,row:number,m:number)=>void){
  const s=f.shelf;
  const edge=Math.min(t-s.left,s.right-t);
  // Leave native rock below the cavern unless the seam extends under it.
  if(f.contoured && t>=f.start && edge<0)return;
  const wave=Math.sin(t*.38+s.phase)+.55*Math.cos(t*.71-s.phase);
  const top=t>=f.start ? 17 : 8;
  const bottom=t>=f.mouth-1 ? 17 : Math.abs(t)<23 ? 10 : 11+Math.round(Math.sin(.42*t+f.phase));
  // Taper the ends, dip below the basin and keep ordinary rock outside
  // the band. The protected tank floor itself belongs to carveBranch.
  const dip=Math.max(0,Math.min(1,(t-f.mouth)/(f.start-f.mouth)));
  const first=8+Math.max(Math.floor(9*dip),Number(Math.abs(t)>3 && wave<-.45));
  const thickness=t>=f.mouth ? 3 : 2+Math.round(wave);
  const last=Math.min(bottom,first+Math.min(edge,thickness));
  const soft=s.fracture!==undefined && Math.abs(t-s.fracture)<=1;
  const tier=s.mixed && Math.abs(t)>3 ? Math.max(0,s.tier-1+Math.round(wave*.8)) : s.tier;
  const material=s.bedrock ? M.Bedrock : soft ? M.Clay : seams[tier].material;
  for(let k=top;k<=bottom;k++)put(t,k,k>=first && k<=last ? material : M.Stone);
}

// The long haul joins both stairs. Fit whole hills between the landings
// and the two drops, leaving level ground to brake and turn around.
export function haulHeight(f:Fault,t:number){
  const r=Math.abs(t);
  if(r<=22){
    if(r<=5 || r>=15)return 0;
    return -Math.sin((r-5)*Math.PI/5)*Math.sin((r-5)*Math.PI/10);
  }
  const edge=t>0 ? f.far : f.dry;
  const outlet=Math.sign(t)===Math.sign(f.outlet) ? Math.abs(f.outlet) : Infinity;
  const low=r<outlet ? 22 : outlet+5;
  const high=Math.min(edge-3,r<outlet ? outlet-5 : edge);
  if(r<=low || r>=high || high-low<8)return 0;
  const count=Math.max(1,Math.round((high-low)/(18+4*Math.sin(f.phase))));
  const width=(high-low)/count,u=(r-low)/width;
  const peak=Math.min(4,width*.19)*(1+.18*Math.sin(f.phase+Math.floor(u)*4));
  return peak*Math.sin(u*Math.PI)**2;
}

// Higher ribs of crystal, crumbling terraces and hanging teeth of ice.
// Each side has a clear walk underneath, with a vein on its upper ledges.
function gallery(f:Fault,t:number){
  const r=Math.abs(t),wave=Math.sin(.32*t+f.phase)+.6*Math.cos(.67*t-f.phase);
  const rock=[M.Crystal,M.Gravel,M.Ice][f.kind];
  const edge=t>0 ? f.far : f.dry;
  const lip=Math.min(r-22,edge-r,Math.abs(t-f.outlet)-1);
  if(r<=22){
    const dip=r>5 && r<15 ? Math.round(Math.sin((r-5)*.6)) : 0;
    return {roof:26,floor:30+dip,rock};
  }
  if(lip<=2)return {roof:23,floor:30,rock};
  const crest=Math.cos(t*.43+f.phase);
  const rise=f.kind===0 ? 2*wave : f.kind===1 ? 4*Math.sin(t*.21+f.phase) : wave;
  const floor=Math.max(32-lip,Math.min(30,Math.round(27-rise)));
  const teeth=f.kind===2 ? 6*Math.pow(Math.max(0,crest),4) : 0;
  const roof=Math.min(floor-4,Math.max(t>=f.mouth ? 18 : 13,
    Math.round(16+wave*2+teeth)));
  return {roof,floor,rock};
}

export function carveFault(f:Fault,put:(t:number,row:number,m:number,gold?:number)=>void){
  const {dry,far,phase,outlet}=f;
  for(let t=-dry;t<far;t++){
    const r=Math.abs(t);
    carveShelf(f,t,put);

    // Continue the short arm past the drill seam. Deep scallops in
    // the ceiling give way to a low lip before the dry descent.
    if(t<=-5){
      const bump=r>16 && r<dry-4 ? Math.round(Math.sin(t*.33+phase)) : 0;
      const floor=lowerWalk+bump;
      const roof=r<=16 ? 4 : Math.max(1,Math.min(floor-3,Math.round(2+2*Math.cos(t*.4+phase))));
      for(let k=roof;k<floor;k++)put(t,k,M.Air);
      for(let k=floor;k<8;k++)put(t,k,M.Stone);
    }

    const natural=gallery(f,t),rock=natural.rock;
    const floor=f.railway ? 30-Math.floor(haulHeight(f,t)) : natural.floor;
    const roof=f.railway ? Math.min(natural.roof,floor-5) : natural.roof;
    if(r>22 && (roof>18 || t<f.mouth && roof>13))put(t,roof-1,rock);
    for(let k=roof;k<floor;k++)put(t,k,M.Air);
    for(let k=floor;k<=Math.max(floor,30);k++)put(t,k,rock);
    if(!f.railway && r>25 && Math.abs(t-outlet)>5 && floor-roof>=8){
      const u=(r+Math.floor(phase))%13;
      if(f.kind===0 && u<4){
        const height=[1,3,4,2][u];
        for(let k=1;k<=height;k++)put(t,floor-k,rock,u===2 && k===3?12:0);
      }
      if(f.kind===1 && u>=6 && u<=9)put(t,floor,M.Clay,u===7?14:0);
      if(f.kind===2 && u<=2)put(t,roof,M.Snow,u===1?10:0);
    }
  }
  // Descend either end. Alternate outcrops catch a fall and allow
  // a depleted starter pack to recharge well before it runs dry.
  for(const sign of [-1,1]){
    const lip=sign<0 ? lowerWalk : f.lip;
    const edge=sign<0 ? dry : far;
    const rock=sign<0 ? M.Stone : M.Crystal;
    const steps=Math.ceil((30-lip)/5);
    for(let u=0;u<=9;u++){
      const t=sign*(edge+u);
      if(sign>0 && !u){
        // The cache wall itself is opened by carveBranch.
        for(let k=23;k<30;k++)put(t,k,M.Air);
        put(t,30,rock);
        continue;
      }
      const roof=lip-4-Math.round(1.5*Math.sin(.63*u+phase));
      put(t,roof-1,rock);
      for(let k=roof;k<30;k++){
        const outer=u>=8+Math.round(Math.sin(.46*k+phase));
        const n=Math.round((k-lip)*steps/(30-lip));
        const shelf=n>=0 && k===lip+Math.round(n*(30-lip)/steps);
        const step=shelf && (n%2===0 ? u<=4 : u>=4);
        put(t,k,outer || step ? rock : M.Air,step && u===6 ? 8 : 0);
      }
      put(t,30,rock);
    }
  }
  // A timber lintel above the fast drop gives the hook a reliable grip.
  // The dry, stepped alternative reaches the supplies one walk deeper.
  const lintel=f.railway ? 25 : 26;
  for(let t=-3;t<=3;t++){
    for(let k=22+Math.abs(t);k<lintel;k++)put(t,k,M.Stone);
    put(t,lintel,M.Wood);
    if(Math.abs(t)<=2)for(let k=30;k<foldGap;k++)put(t,k,M.Air);
  }
  for(const t of [-4,4])put(t,26,M.Stone);
  const end=foldGap+lowerWalk;
  for(let k=30;k<end;k++){
    const n=Math.round((k-30)*4/(end-30));
    const shelf=n>0 && k===30+Math.round(n*(end-30)/4);
    for(let dx=-2;dx<=2;dx++)put(outlet+dx,k,shelf && (n%2 ? dx<=0 : dx>=0) ? M.Stone : M.Air);
  }
}
