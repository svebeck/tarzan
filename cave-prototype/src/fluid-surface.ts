import { cases, ring } from './contour.ts';
import { type Cave, fallingSpan, VISIBLE_FLUID } from './cave.ts';

// A band is a continuous vertical run in one simulation column. Keep air gaps
// (e.g. behind a waterfall or under an overhang) separate from the water above.
type Band = { x:number; bottom:number; top:number; topRow:number; floor:boolean; open:boolean; calm:number; mud:number; waterline?:number; spill?:Drop };
export type Section = { x:number; bottom:number; top:number; cap:number; waterline:number };
// Both halves and every clipped face of a stream share a single source and landing.
export type Drop = {x:number;top:number;bottom:number;half:number;power:number;landed:boolean;mud?:number;hot?:boolean;arc?:boolean;ledge?:boolean};
export type Ribbon = { left:Section; right:Section; fall?:number; mud?:number; drop?:Drop };
const MIN_HAZARDOUS_LAVA_DEPTH=.12;
const FOOT_CONTACT_TOLERANCE=.035;

export function fluidRibbons(mass:Float32Array | Uint8Array, solid:Uint8Array,
    width:number, height:number, time:number, lava=false, sampleX?:number, swamp?:Float32Array,range?:{left:number;right:number}):Ribbon[] {
  // A ribbon extends at most one unit from its column center. A local
  // contact query needs only those columns and their immediate neighbors.
  const first=sampleX===undefined ? range?.left ?? 1 : Math.max(1,Math.ceil(sampleX-1.5));
  const last=sampleX===undefined ? range?.right ?? width-2 : Math.min(width-2,Math.floor(sampleX+.5));
  const start=first-1;
  const columns:Band[][]=Array.from({length:last-first+3},()=>[]);
  const bands=(x:number)=>columns[x-start];
  const wet=(i:number)=>mass[i]>=VISIBLE_FLUID && !solid[i];
  // A shallow spill can spray into the next column. A second strong
  // lane or an opposing wall means this is a wider outlet or a shaft.
  function ledge(i:number,d:number){
    const below=i-width;
    if(!solid[below-d] || !wet(i-d) || !wet(i) || !wet(below) || mass[i]>=.5 || mass[i+width]>=.1)return false;
    // Keep a connected curtain intact, even across a wide opening.
    // Once its middle dries out, each side has its own independent lip.
    for(let n=1;n<=8;n++){
      const col=i%width+n*d;
      if(col<0 || col>=width)break;
      if(solid[below+n*d])return false;
      if(!wet(i+n*d) || !wet(below+n*d))break;
    }
    return mass[below+d]<.08 || mass[i+d]<mass[i]*.6 && mass[below+d]<=mass[below];
  }
  const result:Ribbon[]=[];
  const airborne=new Set<number>();
  for(let x=Math.max(1,start);x<=Math.min(width-2,last+1);x++){
    for(let y=1;y<height-1;y++){
      if(!wet(x+y*width)) continue;
      const bottom=y;
      while(y+1<height-1 && wet(x+(y+1)*width))y++;
      const span=fallingSpan(mass,solid,width,x,bottom,y);
      if(!span){
        pool(x,bottom,y);
        continue;
      }
      const {poolEnd,lip}=span;
      if(poolEnd>bottom)pool(x,bottom,poolEnd-1);
      const landing=bands(x).at(-1);
      let low=bottom,landed=false;
      if(landing?.floor){
        // A residual film can be thinner than the pool threshold. Never
        // bridge an actual dry cell or a solid divider.
        let row=poolEnd-1;
        while(row>landing.topRow && mass[x+row*width]>0 && !solid[x+row*width])row--;
        if(row===landing.topRow){
          low=landing.top+(lava ? .04 : 0);
          landed=true;
        }
      }
      const fed=lip<=y;
      if(fed && !lava && !solid[x+(bottom-1)*width])airborne.add(x+bottom*width);
      if(!fed && (x<first || x>last))continue;
      let volume=0,dissolved=0;
      for(let row=poolEnd;row<lip;row++){
        const i=x+row*width;
        volume+=mass[i];
        dissolved+=swamp?.[i] ?? 0;
      }
      const flow=volume/(lip-poolEnd);
      const mud=Math.min(1,dissolved/volume);
      const top=fed ? lip+Math.min(.15,mass[x+lip*width]) : y+mass[x+y*width];
      const half=lava ? .10+.32*Math.sqrt(flow) : streamRadius(flow);
      // A thin sheet draining over a single shelf turns just beyond the
      // stone. Leave shafts, wide breaches and detached water centred.
      const rim=x+lip*width;
      const thin=!lava && fed && y<=lip+1 && mass[rim]<.5 && mass[rim+width]<.1;
      const side=thin ? Number(ledge(rim,1))-Number(ledge(rim,-1)) : 0;
      // Don't turn the fringe of the same spill into a second waterfall.
      if(thin && !side && (x>1 && ledge(rim-1,1) || x<width-2 && ledge(rim+1,-1)))continue;
      // Leave two art pixels for the stream's sideways curl.
      const offset=side*Math.max(0,.5-half-2/22);
      const center=x+.5-offset;
      const drop:Drop={x:center,top,bottom:low,half,power:Math.sqrt(flow),landed,mud,hot:lava};
      if(offset)drop.ledge=true;
      if(fed)pool(x,lip,y,true,lava ? undefined : drop);
      if(x<first || x>last)continue;
      const edge=(u:number)=>section(u,low,top,false);
      // Terrain clipping splits at cell centres, even for an off-centre jet.
      const mid=edge(x+.5);
      const size=lava ? half : .5;
      const fall=lava ? undefined : flow;
      result.push({left:edge(x+.5-size),right:mid,fall,mud,drop},{left:mid,right:edge(x+.5+size),fall,mud,drop});
    }
  }

  function pool(x:number,bottom:number,y:number,outlet=false,spill?:Drop){
    let depth=0,mud=0;
    for(let row=bottom;row<=y;row++){
      depth+=mass[x+row*width];
      mud+=swamp?.[x+row*width] ?? 0;
    }
    const topCell=x+y*width;
    const floor=!!solid[x+(bottom-1)*width];
    // Trace spray outside the falling core has no support for a flat surface.
    if(!lava && !floor && !outlet && depth<.08)return;
    const open=!solid[topCell+width] || bottom+depth<y+1-.0001;
    const wave=lava && open ? Math.sin(time*2.3+(x+.5)*1.9)*Math.min(.035,depth*.20) : 0;
    // A settled pool also wets the full front-to-back depth of the cave.
    // Blend towards that depth as vertical voids and sideways flow disappear.
    let imbalance=1;
    if(floor) {
      imbalance=0;
      for(let row=bottom;row<=y;row++) {
        const i=x+row*width;
        if(row<y) imbalance=Math.max(imbalance,1-mass[i]);
        for(const j of [i-1,i+1]) if(!solid[j]) imbalance=Math.max(imbalance,Math.abs(mass[i]-mass[j]));
      }
    }
    const calm=Math.max(0,1-imbalance/.02);
    // Trace spray above a shallow outlet shouldn't raise the lip by a whole tile.
    const top=outlet && (lava || depth>=1) ? y+mass[topCell] : bottom+depth+wave;
    bands(x).push({x,bottom:outlet ? bottom-.14 : bottom,top,topRow:y,floor,
      open:open && !outlet,calm,mud:mud/depth,spill});
  }

  // A falling front spreads laterally under its banks in Story. Those
  // unsupported fringes travel with the jet, not as floating pools.
  if(airborne.size)for(const column of columns){
    for(let k=column.length-1;k>=0;k--){
      const b=column[k];
      if(b.floor || b.spill)continue;
      const start=b.x+b.bottom*width;
      for(const d of [-1,1]){
        let i=start+d;
        while(wet(i) && !solid[i-width] && Math.abs(i-start)<=6){
          if(airborne.has(i))break;
          i+=d;
        }
        if(airborne.has(i)){column.splice(k,1);break;}
      }
    }
  }

  // A flooded tunnel ends at rock, not at a second light source. Trace only
  // roofed bands, stopping at air gaps and the first exposed water on each side.
  if(!lava && sampleX===undefined) {
    for(const column of columns) for(const startBand of column) {
      if(startBand.open || startBand.waterline!==undefined) continue;
      const tunnel=[startBand];
      let level=startBand.top;
      startBand.waterline=level;
      for(const band of tunnel) {
        for(const x of [band.x-1,band.x+1]) for(const next of bands(x) ?? []) {
          if(Math.min(band.top,next.top)<=Math.max(band.bottom,next.bottom)) continue;
          level=Math.max(level,next.top);
          if(next.open || next.waterline!==undefined) continue;
          next.waterline=level;
          tunnel.push(next);
        }
      }
      for(const band of tunnel) band.waterline=level;
    }
  }
  function connected(a:Band,b:Band) {
    if(Math.min(a.top,b.top)>Math.max(a.bottom,b.bottom)) return true;
    // Film on consecutive steps follows the same diagonal as marching squares.
    return a.floor && b.floor && Math.abs(a.bottom-b.bottom)===1;
  }
  function section(x:number,bottom:number,top:number,open:boolean,calm=0,waterline=top):Section {
    const film=Math.max(0,Math.min(1,(top-bottom)*1.25));
    return {x,bottom,top,cap:open ? film+(1-film)*calm : 0,waterline};
  }
  function split(band:Band, lower:Band, upper:Band) {
    return Math.max(band.bottom,Math.min(band.top,(lower.top+upper.bottom)*.5));
  }
  function solidRoof(x:number,band:Band,top:number) {
    const roof=band.topRow+1;
    if(top<=roof) return false;
    for(let y=roof;y<top;y++) if(!solid[x+y*width]) return false;
    return true;
  }
  function submergedDivider(x:number,lower:Band|undefined,upper:Band|undefined) {
    // Compaction can put the drawn top below a cell that actually reaches rock.
    return !!lower && !!upper?.floor && solidRoof(x,lower,upper.bottom);
  }
  function meetAtDivider(a:number,b:number,aSplit:boolean,bSplit:boolean) {
    if(aSplit===bSplit) return undefined;
    return aSplit ? a : b;
  }
  for(let x=first;x<=last;x++) for(const band of bands(x)) {
    const center=band.spill?.x ?? x+.5;
    for(const direction of [-1,1]){
      // The falling face already fills the outer half of the bend.
      if(band.spill && (x+.5-center)*direction>0)continue;
      const neighbors=bands(x+direction).filter(other=>connected(band,other));
      function emit(a:Section,b:Section) {
        const ribbon:Ribbon=direction===1 ? {left:a,right:b} : {left:b,right:a};
        if(band.mud>0) ribbon.mud=band.mud;
        result.push(ribbon);
      }
      if(!neighbors.length){
        const face=section(center,band.bottom,band.top,band.open,band.calm,band.waterline);
        // Extend to the bank sample; fluidPatches clips at the rock face.
        // At an open edge the film narrows to a point and the top face vanishes.
        let bank=false;
        for(let y=Math.ceil(band.bottom);y<=band.topRow;y++) {
          if(solid[x+direction+y*width]) { bank=true; break; }
        }
        // Roll an exposed reservoir edge down into its own stream. A
        // midpoint tip leaves a pointed overhang above a draining gap.
        if(!bank && band.spill){
          const reach=direction*band.spill.half;
          const lip=band.spill.top;
          const bend=section(center+reach*.65,band.bottom,lip+(band.top-lip)*.65,false);
          emit(face,bend);
          emit(bend,section(center+reach,band.bottom,lip,false));
          continue;
        }
        const endX=center+direction*(bank ? 1 : .5);
        const tip=band.floor ? band.bottom : (band.bottom+band.top)*.5;
        emit(face,bank ? section(endX,band.bottom,band.top,band.open,band.calm,band.waterline) : section(endX,tip,tip,false));
        continue;
      }
      // When a single column feeds two passages, split it at the intervening
      // gap. Only its outermost upper edge may receive a highlight.
      let bottom=band.bottom;
      for(let k=0;k<neighbors.length;k++){
        const other=neighbors[k];
        const last=k===neighbors.length-1;
        const top=last ? band.top : split(band,other,neighbors[k+1]);
        const opposite=bands(x).filter(b=>connected(other,b));
        const index=opposite.indexOf(band);
        const otherBottom=index===0 ? other.bottom : split(other,opposite[index-1],band);
        const otherTop=index===opposite.length-1 ? other.top : split(other,band,opposite[index+1]);
        const open=last && band.open;
        const otherOpen=index===opposite.length-1 && other.open;
        const side=section(center,bottom,top,open,band.calm,band.waterline ?? band.top);
        // A steep submerged cliff has two different floor heights at the
        // shared face. Each side meets its own bevel on the rock contour.
        const step=otherBottom-bottom;
        const slopeBottom=band.floor && other.floor && bottom===band.bottom &&
          otherBottom===other.bottom && Math.abs(step)>1 ? bottom+Math.sign(step)*.5 : (bottom+otherBottom)*.5;
        // Keep the unbroken fluid column filled up to a submerged divider.
        // Averaging its split with the two band edges opens a wedge in the
        // fluid before it reaches the actual rock contour.
        const midBottom=meetAtDivider(bottom,otherBottom,
          submergedDivider(x+direction,neighbors[k-1],other),
          submergedDivider(x,opposite[index-1],band)) ?? slopeBottom;
        const dividerTop=meetAtDivider(top,otherTop,
          submergedDivider(x+direction,other,neighbors[k+1]),
          submergedDivider(x,band,opposite[index+1]));
        // A newly dug passage can be only partly full. Its ceiling separates
        // the two surfaces even then. Join the water below the rock, without
        // pulling the pool down or stretching a bright lip up the tunnel.
        const againstRoof=last && index===opposite.length-1 &&
          (solidRoof(x,band,otherTop) || solidRoof(x+direction,other,top));
        const bankTop=top>otherTop ? top : band.topRow+1;
        const midTop=dividerTop ?? (againstRoof ? bankTop : (top+otherTop)*.5);
        const otherLevel=other.waterline ?? other.top;
        const midLevel=againstRoof ? Math.max(side.waterline,otherLevel) : (side.waterline+otherLevel)*.5;
        const mid=section(x+.5+direction*.5,midBottom,midTop,
          againstRoof ? open && top>otherTop : open && otherOpen,(band.calm+other.calm)*.5,midLevel);
        emit(side,mid);
        bottom=top;
      }
    }
  }
  return result;
}

type Point = { x:number; y:number };
type SurfacePoint = Point & { cap:number };
export type FluidSurface = [SurfacePoint,SurfacePoint];
export function streamRadius(flow:number){return Math.min(.5,(1+13*Math.sqrt(flow))/22);}
export function streamDensity(flow:number,drop:Drop,depth:number){
  // Only a broad outlet fans out across the tile. A ledge has a narrow neck.
  const flare=drop.ledge ? 1.4 : 12;
  return Math.max(flow,Math.min(.9,flow*flare)*(1-2*Math.max(0,depth)));
}
export type FluidPatch = {
  face:Point[]; drop?:Drop; fall?:number; surface?:FluidSurface; lip?:Point[]; mud?:number;
  waterline?:Point & { slope:number };
  bank?:{dx:number;dy:number;offset:number};
};

// Find the first exposed surface crossed by a moving point. Using the clipped
// edges keeps splashes off banks and lets them work in separate stacked pools.
export function waterCrossing(surfaces:readonly FluidSurface[], from:Point, to:Point) {
  let first=Infinity;
  let crossing: (SurfacePoint & { entering:boolean }) | undefined;
  for(const [a,b] of surfaces) {
    if(Math.max(from.x,to.x)<a.x || Math.min(from.x,to.x)>b.x) continue;
    const slope=(b.y-a.y)/(b.x-a.x);
    const before=from.y-a.y-(from.x-a.x)*slope;
    const after=to.y-a.y-(to.x-a.x)*slope;
    if((before<0)===(after<0)) continue;
    const t=before/(before-after);
    if(t>=first) continue;
    const x=from.x+(to.x-from.x)*t;
    if(x<a.x || x>b.x) continue;
    const cap=a.cap+(b.cap-a.cap)*(x-a.x)/(b.x-a.x);
    if(cap<=0) continue;
    crossing={x,y:a.y+(x-a.x)*slope,cap,entering:after<0};
    first=t;
  }
  return crossing;
}

// Cases 5 and 10 join the two solid corners. The remaining air consists of
// two separate triangles, so simply inverting the mask would cross a rock wall.
const airPolygons = cases.map((_, mask) => {
  if(mask===15) return [];
  const polygons = mask===5 ? [cases[8],cases[2]] : mask===10 ? [cases[1],cases[4]] : [cases[15-mask]];
  return polygons.map(polygon=>{
    const points=polygon.map(i=>ring[i]);
    // The pair of edge midpoints bounds the rock. Cache its linear
    // falloff once per contour, including both disjoint diagonal cases.
    const k=polygon.findIndex((slot,j)=>(slot&1) && (polygon[(j+1)%polygon.length]&1));
    if(k<0)return {points};
    const [u,v]=points[k],[s,t]=points[(k+1)%points.length];
    const dx=2*Math.sign(v-t),dy=2*Math.sign(s-u);
    return {points,edge:{dx,dy,offset:1-dx*(u+.5)-dy*(v+.5)}};
  });
});

function clip(points:Point[], distance:(p:Point)=>number):Point[] {
  const output:Point[]=[];
  if(!points.length) return output;
  let prev=points[points.length-1], d0=distance(prev);
  for(const curr of points) {
    const d1=distance(curr);
    if((d0<0 && d1>0) || (d0>0 && d1<0)) {
      const t=d0/(d0-d1);
      output.push({x:prev.x+(curr.x-prev.x)*t,y:prev.y+(curr.y-prev.y)*t});
    }
    if(d1>=0) output.push(curr);
    prev=curr; d0=d1;
  }
  return output;
}

// Keep the cistern, airborne sheet and receiving pool separate. Compressing
// a full column would subtract the water at the lip and pile it up below.
// Only the render copy is split. Flow and cooling still use the actual mass.
export function sluicePatches(cave:Cave,gate:{target:Point;width:number;spillFloor:number}){
  const {water,solid,width,height}=cave;
  const {target:{x,y},spillFloor:floor}=gate;
  // Once the last airborne water is gone use the ordinary resting surface.
  const air=water.subarray((floor+1)*width,(y+1)*width);
  if(!air.some(v=>v>=VISIBLE_FLUID))return fluidPatches(water,solid,width,height,0);
  const pools=water.slice();
  const sheet:Ribbon[]=[];
  // Spray spreads sideways in the simulation. Draw the falling core only
  // under the open slats, from the lip down to the advancing wet front.
  const level=(col:number)=>{
    let row=floor;
    while(row<y && pools[col+row*width]>=.98)row++;
    return row+pools[col+row*width];
  };
  let left=x,right=x+gate.width-1;
  while(left>cave.left && !solid[left-1+(y+1)*width])left--;
  while(right<cave.right && !solid[right+1+(y+1)*width])right++;
  // Include runoff under the two bevelled edges of the tank.
  for(let col=Math.max(cave.left,left-1);col<=Math.min(cave.right,right+1);col++){
    // Preserve supported water, including any full rows above the landing.
    let row=floor;
    if(solid[col+(floor-1)*width]){
      while(row<y && water[col+row*width]>=.98)row++;
      row++;
    }
    for(;row<=y;row++)pools[col+row*width]=0;
  }
  for(let col=x;col<x+gate.width;col++){
    const outlet=col+y*width;
    if(solid[outlet] || water[outlet]<VISIBLE_FLUID)continue;
    let low=y;
    while(low>floor && water[col+(low-1)*width]>0 && !solid[col+(low-1)*width])low--;
    const top=y+1+Math.min(.12,water[outlet+width]);
    const fall=Math.min(.84,water[outlet]*2.2);
    // Meet the same sloping half-tile surface as the pool, without streaks
    // shining through its face.
    const edge=(x:number)=>{
      const adjacent=col+Math.sign(x-col-.5);
      // The molten surface sits below the bank lip until it solidifies.
      const lava=cave.lava[col+(floor-1)*width];
      const bottom=low===floor && lava>0 ? floor-1+lava-.04 :
        Math.max(low,(level(col)+level(adjacent))*.5-.035);
      return {x,bottom,top,waterline:top,cap:0};
    };
    const mid=edge(col+.5);
    const drop:Drop={x:col+.5,top,bottom:mid.bottom,half:streamRadius(fall),power:Math.sqrt(fall),landed:low===floor};
    sheet.push({left:edge(col),right:mid,fall,drop},{left:mid,right:edge(col+1),fall,drop});
  }
  const ribbons=fluidRibbons(pools,solid,width,height,0);
  return clipRibbons(ribbons.concat(sheet),solid,width,height,false);
}

export function fluidPatches(mass:Float32Array | Uint8Array, solid:Uint8Array,
    width:number, height:number, time:number, lava=false, sampleX?:number, swamp?:Float32Array,range?:{left:number;right:number}):FluidPatch[] {
  return clipRibbons(fluidRibbons(mass,solid,width,height,time,lava,sampleX,swamp,range),solid,width,height,lava,sampleX);
}

function clipRibbons(ribbons:Ribbon[],solid:Uint8Array,width:number,height:number,lava:boolean,sampleX?:number){
  const patches:FluidPatch[]=[];
  for(const {left,right,mud,fall,drop} of ribbons) {
    if(sampleX!==undefined && (sampleX<left.x || sampleX>right.x)) continue;
    // Every half-ribbon (including its extension into a bank) lies between
    // two terrain sample centers, so it only crosses squares in one column.
    const x=Math.floor((left.x+right.x)*.5-.5);
    const firstY=Math.max(0,Math.floor(Math.min(left.bottom,right.bottom)-.5));
    const lastY=Math.min(height-2,Math.floor(Math.max(left.top,right.top)-.5));
    const interpolate=(u:number,a:number,b:number)=>a+(b-a)*(u-left.x)/(right.x-left.x);
    const level=(p:Point)=>interpolate(p.x,left.top,right.top)-p.y;
    const cap=(u:number)=>interpolate(u,left.cap,right.cap);
    // Share one linear depth reference across all clipped faces in the ribbon.
    const waterline=lava ? undefined : {x:left.x,y:left.waterline,slope:(right.waterline-left.waterline)/(right.x-left.x)};
    for(let y=firstY;y<=lastY;y++) {
      const i=x+y*width;
      const mask=Number(!!solid[i])+2*Number(!!solid[i+1])+4*Number(!!solid[i+width+1])+8*Number(!!solid[i+width]);
      for(const {points:polygon,edge} of airPolygons[mask]) {
        let face=polygon.map(([u,v])=>({x:x+.5+u,y:y+.5+v}));
        face=clip(face,p=>p.x-left.x);
        face=clip(face,p=>right.x-p.x);
        face=clip(face,p=>p.y-interpolate(p.x,left.bottom,right.bottom));
        face=clip(face,level);
        if(face.length<3) continue;
        const patch:FluidPatch={face};
        if(mud!==undefined) patch.mud=mud;
        if(fall!==undefined) patch.fall=fall;
        if(drop)patch.drop=drop;
        patches.push(patch);
        if(sampleX!==undefined) continue; // Contact only needs the front face.
        if(edge && !lava && !drop){
          const {dx,dy,offset}=edge;
          patch.bank={dx,dy,offset:offset-dx*x-dy*y};
        }
        if(waterline) patch.waterline=waterline;
        if(!left.cap && !right.cap) continue;
        // Only a left-to-right upper edge on the actual waterline has a top
        // face. Its endpoints are the exact intersections with the rock.
        for(let k=0;k<face.length;k++){
          const a=face[k], b=face[(k+1)%face.length];
          if(b.x-a.x>1e-8 && Math.abs(level(a))<1e-8 && Math.abs(level(b))<1e-8){
            patch.surface=[{...a,cap:cap(a.x)},{...b,cap:cap(b.x)}];
            break;
          }
        }
        const lipDepth=lava ? .085 : .045+.026*(mud ?? 0);
        patch.lip=clip(face,p=>lipDepth*cap(p.x)-level(p));
      }
    }
  }
  return patches;
}

export function lavaDepthAt(mass:Float32Array, solid:Uint8Array, width:number, height:number,
    time:number, foot:Point) {
  const {x,y}=foot;
  if(x<0 || x>=width || y<0 || y>=height) return null;
  const col=Math.floor(x),row=Math.floor(y);
  let nearby=false;
  for(let u=Math.max(1,col-1);u<=Math.min(width-2,col+1) && !nearby;u++) {
    for(let v=Math.max(1,row-1);v<=Math.min(height-2,row+1);v++) {
      if(mass[u+v*width]>=VISIBLE_FLUID) {nearby=true;break;}
    }
  }
  if(!nearby) return null;

  // Use the exposed face after clipping against rock, so a pool beside a
  // bevel cannot ignite boots standing on the dry side of the same tile.
  const spans:[number,number][]=[];
  for(const {face} of fluidPatches(mass,solid,width,height,time,true,x)) {
    let low=Infinity,high=-Infinity;
    for(let i=0;i<face.length;i++) {
      const a=face[i],b=face[(i+1)%face.length];
      if(x===a.x) {low=Math.min(low,a.y);high=Math.max(high,a.y);}
      if(x<=Math.min(a.x,b.x) || x>=Math.max(a.x,b.x)) continue;
      const at=a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
      low=Math.min(low,at);high=Math.max(high,at);
    }
    if(high>low) spans.push([low,high]);
  }
  // Merge patches along the scanline so a terrain grid seam cannot split
  // one visible pool into two thin films.
  spans.sort((a,b)=>a[0]-b[0]);
  let bottom=Infinity,top=-Infinity;
  const hazardous=()=>top-bottom>=MIN_HAZARDOUS_LAVA_DEPTH && y>=bottom-FOOT_CONTACT_TOLERANCE && y<top;
  for(const [low,high] of spans) {
    if(low>top+1e-8) {
      if(hazardous()) return Math.max(0,y-bottom);
      bottom=low;
    }
    top=Math.max(top,high);
  }
  return hazardous() ? Math.max(0,y-bottom) : null;
}

export function touchesLava(mass:Float32Array, solid:Uint8Array, width:number, height:number,time:number,point:Point) {
  return lavaDepthAt(mass,solid,width,height,time,point)!==null;
}
