import { cases, ring } from './contour.ts';
import { VISIBLE_FLUID } from './cave.ts';

// A band is a continuous vertical run in one simulation column. Keep air gaps
// (e.g. behind a waterfall or under an overhang) separate from the water above.
type Band = { x:number; bottom:number; top:number; topRow:number; floor:boolean; open:boolean; calm:number; streamWidth:number; mud:number; waterline?:number };
export type Section = { x:number; bottom:number; top:number; cap:number; waterline:number };
export type Ribbon = { left:Section; right:Section; fall?:number; mud?:number };
const MIN_HAZARDOUS_LAVA_DEPTH=.12;
const FOOT_CONTACT_TOLERANCE=.035;

// Follow water over a bank, even when only a trickle remains. Free falls
// need a distinct core to exclude spray spreading sideways under a ceiling.
function fallingWater(band:Band,column:Band[],mass:Float32Array|Uint8Array,solid:Uint8Array,width:number) {
  const {x,topRow,top}=band,topCell=x+topRow*width;
  // Thin runoff from the next step already follows the diagonal shoreline.
  // Its spray can occupy several rows without forming a vertical drop.
  if(band.floor && top-band.bottom<1){
    const floorCell=x+band.bottom*width;
    for(const side of [-1,1]){
      const step=floorCell+side;
      if(solid[step] && mass[step+width]>=VISIBLE_FLUID)return;
    }
  }
  let high=topRow+mass[topCell],fall=0,spill=false;
  for(let y=Math.ceil(top);y<=topRow;y++) {
    const i=x+y*width;
    if(mass[i]>=.8*Math.max(mass[i-1],mass[i+1]))fall=Math.max(fall,mass[i]);
    for(const side of [-1,1]) {
      // The centre of a three-tile drain is one wet cell from the bank.
      const adjacent=i+side;
      if(!solid[adjacent] && (x+2*side<0 || x+2*side>=width))continue;
      const bank=solid[adjacent] ? adjacent : adjacent+side;
      if(!solid[bank] || mass[bank+width]<VISIBLE_FLUID || mass[i+width]<VISIBLE_FLUID)continue;
      if(bank!==adjacent && (mass[adjacent]<VISIBLE_FLUID || mass[adjacent+width]<VISIBLE_FLUID))continue;
      high=y+1+Math.min(.2,mass[i+width]);
      fall=Math.max(fall,mass[i]);
      spill=true;
    }
  }
  if(high-top<=1 || !spill && (solid[topCell+width] || fall<.05))return;
  let low=top;
  if(spill && !band.floor) {
    // At the end of a pour individual cells can fall below the pool
    // visibility threshold. Bridge only a continuous film down to water.
    const pool=column.find(b=>b.floor && b.top<band.bottom);
    if(pool) {
      let row=band.bottom-1;
      while(row>pool.topRow && mass[x+row*width]>0 && !solid[x+row*width])row--;
      if(row===pool.topRow)low=pool.top;
    }
  }
  return {low,high,fall};
}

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
  for(let x=Math.max(1,start);x<=Math.min(width-2,last+1);x++){
    for(let y=1;y<height-1;y++){
      if(!wet(x+y*width)) continue;
      const bottom=y;
      let depth=mass[x+y*width];
      let mud=swamp?.[x+y*width] ?? 0;
      while(y+1<height-1 && wet(x+(y+1)*width)) {
        y++;
        depth+=mass[x+y*width];
        mud+=swamp?.[x+y*width] ?? 0;
      }
      const topCell=x+y*width;
      const floor=!!solid[x+(bottom-1)*width];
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
      const wetTop=y+mass[topCell];
      const poolTop=bottom+depth;
      // Join a draining lava band to its neighbors at the occupied height.
      // Compacting it first disconnects the fall from the pool feeding it.
      const draining=lava && wetTop-poolTop>.12;
      const streamWidth=draining ? .09+.26*depth/(y-bottom+1) : 0;
      bands(x).push({
        x,bottom,top:draining ? wetTop : poolTop+wave,topRow:y,floor,
        open:open && !draining,calm,streamWidth,mud:mud/depth
      });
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
  const result:Ribbon[]=[];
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
    if(top<=roof || mass[x+band.topRow*width]<1-VISIBLE_FLUID) return false;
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
    const center=x+.5;
    // Render falling water independently of the compacted pool used for
    // swimming, without adding a second splash surface.
    if(!lava && sampleX===undefined && band.topRow>band.top) {
      const flow=fallingWater(band,bands(x),mass,solid,width);
      if(flow) {
        const {low,high,fall}=flow;
        const mid=section(center,low,high,false);
        result.push(
          {left:section(x,low,high,false),right:mid,fall,mud:band.mud},
          {left:mid,right:section(x+1,low,high,false),fall,mud:band.mud}
        );
        // A trickle reaching the pool below has no suspended surface of its own.
        if(low<band.top)continue;
      }
    }
    for(const direction of [-1,1]){
      const neighbors=bands(x+direction).filter(other=>connected(band,other));
      function emit(a:Section,b:Section) {
        const ribbon:Ribbon=direction===1 ? {left:a,right:b} : {left:b,right:a};
        if(band.mud>0) ribbon.mud=band.mud;
        result.push(ribbon);
      }
      if(!neighbors.length){
        const face=section(center,band.bottom,band.top,band.open,band.calm,band.waterline);
        if(band.streamWidth) {
          // A free edge narrows into a stream. Any side touching the pool
          // still meets it at the shared boundary below.
          emit(face,section(center+direction*band.streamWidth,band.bottom,band.top,false));
          continue;
        }
        // Extend to the bank sample; fluidPatches clips at the rock face.
        // At an open edge the film narrows to a point and the top face vanishes.
        let bank=false;
        for(let y=band.bottom;y<=band.topRow;y++) {
          if(solid[x+direction+y*width]) { bank=true; break; }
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
        // A pool can meet a solid bank above a short, flooded passage. Carry
        // the higher surface to the bank and let the contour clip its edge.
        const againstRoof=last && index===opposite.length-1 &&
          (solidRoof(x,band,otherTop) || solidRoof(x+direction,other,top));
        const midTop=dividerTop ?? (againstRoof ? Math.max(top,otherTop) : (top+otherTop)*.5);
        const midLevel=(side.waterline+(other.waterline ?? other.top))*.5;
        const mid=section(center+direction*.5,midBottom,midTop,
          open && otherOpen || againstRoof && (open || otherOpen),(band.calm+other.calm)*.5,midLevel);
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
export type FluidPatch = { face:Point[]; fall?:number; surface?:FluidSurface; lip?:Point[]; mud?:number; waterline?:Point & { slope:number } };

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
  return polygons.map(polygon=>polygon.map(i=>ring[i]));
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

export function fluidPatches(mass:Float32Array | Uint8Array, solid:Uint8Array,
    width:number, height:number, time:number, lava=false, sampleX?:number, swamp?:Float32Array,range?:{left:number;right:number}):FluidPatch[] {
  const patches:FluidPatch[]=[];
  for(const {left,right,mud,fall} of fluidRibbons(mass,solid,width,height,time,lava,sampleX,swamp,range)) {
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
      for(const polygon of airPolygons[mask]) {
        let face=polygon.map(([u,v])=>({x:x+.5+u,y:y+.5+v}));
        face=clip(face,p=>p.x-left.x);
        face=clip(face,p=>right.x-p.x);
        face=clip(face,p=>p.y-interpolate(p.x,left.bottom,right.bottom));
        face=clip(face,level);
        if(face.length<3) continue;
        const patch:FluidPatch={face};
        if(mud!==undefined) patch.mud=mud;
        if(fall!==undefined) patch.fall=fall;
        patches.push(patch);
        if(sampleX!==undefined) continue; // Contact only needs the front face.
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
