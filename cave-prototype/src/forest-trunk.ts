import { noise } from './art.ts';
import { ART_PIXELS as S } from './render-scale.ts';

type Paint=(x:number,y:number,width:number,height:number,color:string)=>void;

type Knot={x:number;y:number;size:number};

function barkRow(rect:Paint,shade:(tone:number)=>string,cx:number,seed:number,center:number,
    y:number,r:number,flare:number,light:number,knot?:Knot){
  const dy=knot ? (y-knot.y)*.46 : 0;
  const offset=knot ? dy*.18+Math.sin(dy*.42)-knot.x : 0;
  const drift=1.5*Math.sin(y*.053+seed);
  let start=-r,last='';
  for(let x=-r;x<=r;x++){
    const side=x/r;
    const dx=x+offset;
    const ring=knot ? (Math.sqrt(dx*dx+dy*dy)+.28*Math.abs(dy))/knot.size : Infinity;
    // Split long bark ridges around knots and fan them into the root flare.
    const grain=x*(1-.28*flare)+drift+2.2*Math.sin(y*.041+x*.14+seed)
      +1.4*Math.sin(y*.079-x*.07)-dx*Math.max(0,1.8-ring)*.84;
    const u=grain/8+seed,b=Math.floor(u),f=u-b;
    const chip=noise(Math.floor(grain/2),Math.floor((y+grain*.7)/5));
    const vein=noise(b,cx);
    const split=noise(b,Math.floor((y+vein*32)/29));
    let tone=light-2.15*side+vein*1.5+chip*.86-1.1;
    if(f<.14 && split>.14)tone-=2.2;
    else if(f<.32 && split>.27)tone+=1.05;
    else if(f>.72)tone-=.75;
    if(ring<1.18){
      if(ring<.49)tone=1+chip;
      else if(ring<.73)tone=dx>0 ? 4 : 2;
      else if(ring<.89)tone-=1;
      else if(dx<0)tone+=1.2;
    }
    if(Math.abs(x)>=r-1)tone=x<0 ? 2 : 0;
    const ink=shade(tone);
    if(ink!==last){
      if(last)rect(center+start,y,x-start,1,last);
      start=x;last=ink;
    }
  }
  rect(center+start,y,r+1-start,1,last);
}

// Foreground oak. Keep the centre solid to the collision boundary and let
// the bark and root flare break the silhouette outside it by a few pixels.
export const barkMargin=11;
export function paintCuttableOak(rect:Paint,width:number,height:number,post:boolean){
  const bark=['#210f22','#381327','#52202a','#6a2427','#8d3424','#aa4626','#c55d2c','#e38239','#ffb555'];
  const shade=(tone:number)=>bark[Math.max(0,Math.min(8,Math.floor(tone)))];
  const mid=width/2;
  const knots=[{x:-7,y:Math.round(height*.62),size:7},{x:11,y:Math.round(height*.24),size:4}];
  for(let y=0;y<height;y++){
    const lean=Math.round(1.6*Math.sin(y*.068));
    const flare=Math.max(0,1-y/26)**2;
    const r=mid+Math.max(Math.abs(lean),2+Math.round(flare*5+Math.sin(y*.17)));
    const light=4.8+.4*Math.sin(y*.12)-Math.max(0,6-y)*.34;
    barkRow(rect,shade,mid,3,mid+lean,y,r,flare,light,knots.find(k=>Math.abs(k.y-y)<21));
  }
  if(!post){
    // Let the crown overlap the trunk instead of ending in a straight line.
    const leaves=['#52122a','#8c1c2a','#bc3428','#e35320','#ff952b'];
    for(let x=-4;x<width+3;x+=3){
      const tip=height-6-Math.round(3*Math.sin(x*.29)+noise(x,7)*5);
      rect(x,tip,6,height-tip+2,leaves[0]);
      rect(x+1,tip+2,5,height-tip+2,leaves[1]);
      rect(x,tip+5,4,height-tip,leaves[2]);
      rect(x+1,tip+8,5,4,leaves[3]);
      if(noise(x,width)>.6)rect(x+1,tip+10,3,2,leaves[4]);
    }
    return;
  }
  // The cut log on Crown Walk is clamped to the iron saddle above it.
  const top=height-6;
  rect(mid-8,top,16,17,'#201124');
  rect(mid-6,top,12,15,'#523340');
  rect(mid-5,top,2,15,'#946052');
  rect(-2,top-2,width+4,10,'#200f21');
  rect(-1,top,width+2,7,'#4e3040');
  rect(0,top+5,width,2,'#9b6150');
  rect(3,top+6,mid,1,'#e49a55');
  for(const x of [5,width-6]){
    rect(x-2,top,5,5,'#291524');
    rect(x-1,top+1,3,3,'#ac5d33');
    rect(x-1,top+3,2,1,'#ffcb71');
  }
}

// Exposed grain stays inside the surviving tile. Even a narrow cut leaves
// the full opening clear for the miner and the targeting cursor.
export function paintOakCut(rect:Paint,x:number,y:number,dx:number,dy:number){
  const colors=dy<0 ? ['#271226','#7e3526','#bf5d2f','#54212a'] :
    ['#391527','#ffce74','#db813d','#944025'];
  for(let i=0;i<S;i++){
    const chip=noise(Math.floor(i/2),x+y);
    const length=2+Math.floor(chip*4)+(noise(i,y)>.88 ? 3 : 0);
    const u=x+(dx ? (dx===1 ? S-1 : 0) : i);
    const v=y+(dy ? (dy===1 ? S-1 : 0) : i);
    for(let d=0;d<length;d++){
      rect(u-d*dx,v-d*dy,1,1,colors[d===0?0:d===length-1?3:d===1 && chip>.25?1:2]);
    }
  }
}

// World pixels, bottom up. Keep all grain, scars and shelf fungi on the same
// grid as the miner. The terrain in front cuts the final outline of the roots.
export function paintTrunk(rect:Paint,surface:Uint8Array,cx:number,top:number,tropical:boolean){
  const bark=tropical
    ? ['#181529','#24192d','#342039','#47253a','#593039','#6a393a','#874c41','#a86746','#ca884d']
    : ['#23132a','#31162c','#461a32','#5b2033','#722936','#8f3731','#a94c32','#cb6838','#ea944b'];
  const moss=tropical ? ['#112835','#18403c','#246045','#528344','#8ca842']
    : ['#2b1d2b','#40302b','#57512b','#807530','#af993e'];
  const ground=(x:number)=>S*surface[Math.max(0,Math.min(surface.length-1,Math.floor(x/S)))];
  // Interpolate single-tile slopes. Preserve the edge at a cliff or shaft.
  function bank(x:number){
    const cell=x/S-.5,a=Math.floor(cell);
    const here=ground(a*S),next=ground((a+1)*S);
    return Math.abs(here-next)>S ? ground(x) : here+(next-here)*(cell-a);
  }
  const base=ground(cx);
  const seed=noise(cx,top)*30;
  const radius=Math.round(22+noise(cx,7)*10);
  const lean=(v:number)=>Math.round(4*Math.sin(v*.027+seed)+2*Math.sin(v*.058+seed*.5));
  const foot=cx+lean(base);
  const shade=(tone:number)=>bark[Math.max(0,Math.min(8,Math.floor(tone)))];
  // Continue the entire core behind the bank. Sample both sides so a downhill
  // edge never ends at the height of the uphill side, even on a steep step.
  let low=base;
  const footprint=radius+14;
  for(let x=foot-footprint;x<=foot+footprint;x++)low=Math.min(low,ground(x));
  low-=S;
  const knots=[];
  for(let y=base+43+Math.floor(noise(cx,53)*143);y<top-82;y+=132+Math.floor(noise(y,cx)*108)){
    knots.push({y,x:(noise(cx,y)>.5 ? 1 : -1)*Math.round(radius*(.21+noise(y,19)*.42)),size:4+noise(y,8)*5});
  }
  const sun=3.8+noise(cx,11)*.85;
  for(let y=low;y<top;y++){
    const v=Math.max(base,y),center=cx+lean(v);
    const flare=Math.max(0,1-(v-base)/60)**2;
    const r=radius+Math.round(8*flare+2*Math.sin(v*.046+cx)+Math.min(4,(top-v)*.008));
    const knot=knots.find(k=>Math.abs(k.y-y)<34);
    const light=sun+.52*Math.sin(y*.043+seed)-Math.max(0,y-top+96)/36;
    barkRow(rect,shade,cx,seed,center,y,r,flare,light,knot);
  }

  // Overlapping buttress roots. Each one leaves the trunk high up, curls
  // outwards and buries its tip at the local height of the sloping bank.
  for(const dir of [-1,1]){
    for(const front of [false,true]){
      const length=Math.round(radius+(front ? 9 : 23)+noise(cx,dir)*10);
      const start=front ? 1 : radius*.58;
      const span=Math.round(length-start);
      const high=front ? 32 : 52;
      for(let i=2;i<span;i++){
        const t=i/span,x=Math.round(foot+dir*(start+i));
        const soil=bank(x);
        if(Math.abs(soil-base)>3*S)break;
        const ridge=high*(1-Math.sqrt(t))**2+11-14*t+1.6*Math.sin(i*.27+seed);
        const h=Math.round(base+(soil-base)*t+ridge);
        const bottom=Math.min(h-1,Math.floor(soil)-S,ground(x)-S);
        const edge=Math.round(2+6*(1-t)+Math.sin(i*.18));
        const tint=(dir<0 ? 5 : 3.8)+(front ? 0 : -.35)+noise(i>>2,cx)*1.1;
        const shadow=Math.min(h-bottom,2*i+edge);
        rect(x,h-shadow,1,shadow,shade(1+noise(i>>2,seed)*1.5));
        if(h-shadow>bottom && i>6)rect(x,bottom,1,h-shadow-bottom,shade(tint-1.6));
        rect(x,h-edge*2,1,edge*2,shade(tint-1));
        rect(x,h-edge,1,edge,shade(tint));
        rect(x,h-2,1,2,shade(tint+1.6));
        rect(x,h-2*edge+1,1,2,shade(tint-2));
        if(t>.26 && h>soil-3 && noise(i>>2,seed)>.23){
          const tuft=Math.floor(noise(i,cx)*4);
          rect(x,h-4-tuft,1,6+tuft,moss[0]);
          rect(x,h-2-tuft,1,5+tuft,moss[1]);
          rect(x,h-1,1,2+tuft%2,moss[2]);
          rect(x,h+1+tuft%2,1,1,moss[3]);
        }
      }
    }
  }

  // Fan out a few low fronds where roots disappear into the grass.
  const fern=tropical ? moss : ['#29192a','#4a2330','#87332b','#be582a','#ef9236'];
  for(const dir of [-1,1]){
    const x=foot+dir*(radius+Math.round(13*noise(dir,cx)));
    const y=Math.round(bank(x))-3;
    if(y<1 || Math.abs(y-base)>2*S)continue;
    const leaves=noise(cx,dir+17)>.5 ? fern : moss;
    for(let i=-3;i<=3;i++){
      const reach=11+Math.round(8*noise(cx+i,dir));
      for(let j=0;j<=reach;j++){
        const t=j/reach,u=x+Math.round(i*5*t);
        const v=y+Math.round(j*(1-.18*Math.abs(i)) + 6*t*(1-t));
        const w=Math.ceil(2.5*(1-t)+.3);
        rect(u-w,v-2,w*2+1,3,leaves[0]);
        rect(u-w,v-1,w*2,2,leaves[t<.4?1:2]);
        if(j%3!==1)rect(u-w,v,w,1,leaves[t<.65?3:4]);
      }
    }
  }

  // Small brackets catch warm light under the canopy.
  for(const {x,y} of knots){
    const dir=Math.sign(x);
    if(noise(y,44)<.47)continue;
    for(let i=0;i<1+Math.floor(noise(y,7)*3);i++){
      const v=y-24+i*8,w=5+Math.floor(noise(i,y)*8);
      const u=cx+lean(v)+dir*(radius-4)-(dir<0 ? w : 0);
      rect(u+2,v,w-2,4,bark[1]);
      rect(u,v+2,w+1,3,bark[2]);
      rect(u+1,v+3,w-1,2,tropical?moss[2]:bark[6]);
      rect(u+2,v+5,w-3,1,tropical?moss[4]:bark[8]);
      if(w>5)rect(u+3,v+6,w-5,1,tropical ? moss[3] : bark[6]);
    }
  }
}
