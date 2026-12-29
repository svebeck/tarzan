import type * as T from 'three';
import {LIQUID_FRONT,ROCK_FRONT} from './art.ts';
import {panel} from './woodland-art.ts';
import {ART_PIXELS as px} from './render-scale.ts';
import {type Brush,beam,timberPost} from './timber-art.ts';
import {WIDTH} from './generator.ts';
import type {DesertPlan} from './desert-maps.ts';

const ink='#32172a',shadow='#572234',rust='#943e32',ochre='#c46336',sun='#ee9843',
  gold='#ffcb69',lapis='#134454',turquoise='#2e9191';

// Scored sandstone blocks with chipped corners, hewn faces and a sunlit lip.
function course(r:Brush,x:number,y:number,w:number,h:number,seed:number){
  r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,shadow);
  r(x+1,y+3,w-3,h-4,seed%3===0?rust:ochre);
  r(x+2,y+h-3,w-5,2,sun);
  const u=x+2+seed%Math.max(1,w-8);
  r(u,y+4,5,1,rust);r(u+2,y+5,4,1,shadow);
  r(x+w-4,y+h-3,3,2,rust);
}
function cornice(r:Brush,x:number,y:number,w:number){
  r(x,y,w,11,ink);r(x+1,y+1,w-2,9,lapis);r(x+2,y+8,w-4,2,gold);
  r(x+2,y+1,w-4,2,ochre);
  for(let u=x+4;u<x+w-6;u+=10){
    r(u,y+3,4,5,turquoise);r(u+1,y+4,2,3,sun);
  }
}
function wheel(r:Brush,cx:number,cy:number){
  for(let j=-20;j<=20;j++)for(let i=-20;i<=20;i++){
    const d=Math.hypot(i,j),spoke=Math.min(Math.abs(i),Math.abs(j),Math.abs(Math.abs(i)-Math.abs(j)));
    if(d>20 || d<14 && spoke>2 && d>6)continue;
    r(cx+i,cy+j,1,1,d>19 || d<15 && d>=14 || d<14 && spoke===2 && d>5 ? ink :
      d<4?gold:d<7?shadow:d>17?sun:rust);
  }
}
function caravan(r:Brush){
  // A torn, sagging canopy and the buried axle frame the ladder.
  timberPost(r,35,13,65,6);timberPost(r,113,13,51,6);
  for(let u=0;u<102;u++){
    const y=78-Math.round(15*u/102+8*Math.sin(u*.031));
    const drop=8+(u%17<8?u%17:16-u%17);
    r(u+24,y-drop,1,drop+3,ink);
    r(u+24,y-drop+2,1,drop,u%34<17?'#b5343d':'#e98e51');
    r(u+24,y,1,2,gold);
  }
  for(const v of [10,20,30])beam(r,21,v,103,10,v);
  beam(r,7,9,46,6);wheel(r,40,9);wheel(r,115,17);
}

function pier(r:Brush,w:number,top:number,canal:boolean){
  for(const x of [18,w-19]){
    for(let v=0;v<top;v+=22){
      r(x-17,v,34,22,'#35192c');r(x-16,v+2,29,20,canal?'#682c30':'#4c2636');
      r(x-16,v+2,5,20,canal?'#994633':'#704137');
    }
    for(let v=0;v<top-12;v+=66){
      r(x-17,v,34,4,'#441d31');r(x-16,v+2,32,1,'#b0603f');
      r(x-11,v+6,3,33,'#803744');
    }
  }
  for(let u=0;u<w;u++){
    const a=Math.abs(2*u/w-1);
    const drop=canal?16+Math.floor(a*7):22+Math.round((1-Math.sqrt(1-a*a))*98);
    r(u,top-drop,1,drop,ink);r(u,top-drop+3,1,drop-3,canal?rust:'#633040');
    r(u,top-drop+3,1,3,canal?sun:'#b26947');
  }
}

export function desertLandmarks(root:T.Group,plan:DesertPlan,anchors:{group:T.Object3D;cell:number}[]){
  const paint=(x:number,y:number,w:number,h:number,z=-.94)=>panel(root,x,y,z,w,h,px).rect;
  // Marks cut into a diggable tile disappear with that tile.
  function face(x:number,y:number){
    const {mesh,rect}=panel(root,x+.5,y,ROCK_FRONT+.04,1,1,px);
    anchors.push({group:mesh,cell:x+y*WIDTH});
    return rect;
  }
  if(plan.id===183 || plan.id===191){
    const cap=plan.id===191;
    for(const x of cap?[27,28,29,30]:[25,26]){
      const r=face(x,cap?31:27);
      for(let u=0;u<22;u++){
        const j=(cap?2:11)+Math.round(Math.sin((x*22+u)*.23)*2);
        r(u,j,1,2,'#ac5934');r(u,j+2,1,1,'#ffe79d');
        if(u%5===1)r(u,j+4,2,1,gold);
      }
    }
  }
  function pylon(x:number,y:number,h:number,w:number,cap=true){
    const r=paint(x,y,w+1,h),width=w*px;
    for(let i=0;i<2*h;i++){
      const cut=Math.min(Math.floor(i/4),Math.floor(width/5));
      course(r,11+cut,i*11,width-cut*2,11,i*7);
    }
    cornice(r,2,0,width+18);
    if(cap)cornice(r,5,h*px-11,width+12);
  }
  if(plan.id===180)caravan(paint(26,25.9,7,4));
  if(plan.id===181){
    for(const x of [19.5,26.5]){
      const r=paint(x,26,2,8,ROCK_FRONT+.04);
      for(let j=0;j<16;j++)course(r,11,11*j,22,11,j*5);
      for(const y of [0,80,165])cornice(r,6,y,32);
    }
  }
  if(plan.id===244){
    // Put the sunken masonry just inside the front tint, behind the ladder rails.
    const r=paint(49.5,16,17,8,LIQUID_FRONT+.01);
    for(const x of [0,227,355]){
      const height=x===227?180:69;
      for(let y=0;y<height;y+=11){
        r(x,y,18,11,'#102640');r(x+1,y+1,15,9,'#245057');r(x+2,y+8,12,2,'#467676');
      }
      cornice(r,x-4,2,26);
    }
    for(const y of [65,170])cornice(r,226,y,25);
    for(const x of [30,107,149]){
      r(x,0,9,6,'#245057');r(x+2,6,4,4,'#467676');
    }
  }
  if(plan.id===241){
    // A watch post visible above the first dune, and a fractured shaft cap.
    pylon(18,26,7,1);pylon(23,26,7,1);
    const r=paint(20.5,26,8,9,-.85);
    for(let i=0;i<4;i++)course(r,i*44,151,44,16,i*7);
    for(let i=0;i<5;i++)course(r,i*35+4,167,24,17,i*5);
    cornice(r,0,143,176);
    for(const x of [40,41]){
      const crack=face(x,25);
      for(let j=0;j<22;j++){
        const u=10+Math.round(Math.sin(j*.4)*3);
        crack(u,j,3,1,ink);crack(u+3,j,1,1,sun);
      }
    }
  }
  if(plan.id===190){
    // The upper colonnade straddles the open chute. Its foundations continue
    // behind the moving floor, leaving both ladder shafts in the foreground.
    for(const x of [33,38,43]){
      const r=paint(x,14,2,12,-1.36);
      for(let j=0;j<24;j++){
        const inset=j%2?3:2;
        r(inset,j*11,44-2*inset,11,ink);
        r(inset+1,j*11+1,41-2*inset,9,'#522b35');
        r(inset+1,j*11+8,40-2*inset,2,'#733634');
      }
    }
  }
  if(plan.id===192){
    pylon(22,26,10,3);
    const r=paint(22,36,3,3);
    for(let j=0;j<57;j++){
      const w=30-Math.floor(j*.5);
      r(33-w,j,2*w,1,ink);r(34-w,j,w-1,1,gold);r(33,j,w-1,1,rust);
    }
  }
  if(plan.id===193){
    for(const [x,h,w] of [[20,3,6],[41,5,7],[64,2,5]]){
      // A low drift spills through the mouth and obscures the buried rungs.
      for(let i=x-2;i<x+2;i++){
        const sand=face(i,25);
        for(let u=0;u<px;u++){
          const h=14-Math.round(Math.cos((i*px+u)*.145)*3);
          sand(u,h,1,1,'#da8844');
          if(u%6===1)sand(u,h+2,2,1,'#ffe694');
        }
      }
      const r=paint(x,26,w,h);
      for(let i=0;i<2*h;i++){
        const inset=(h*2-i)*3;
        course(r,inset,i*11,w*px-2*inset,11,i*5);
      }
      cornice(r,0,h*px-11,w*px);
      for(let j=0;j<h*px-11;j++){
        const inset=28+Math.round(j*.22);
        r(w*11-inset,j,inset*2,1,ink);
        r(w*11-inset+3,j,inset*2-6,1,shadow);
        if(j%11===0)r(w*11-inset+3,j,inset*2-6,2,ink);
        if(j%11===1)r(w*11-inset+4,j,inset*2-8,1,rust);
      }
    }
  }
  if(plan.id===195){
    // A broken timber sluice frames the gust at the turn of the dry canal.
    const r=paint(91,18,8,7);
    for(const x of [18,152]){
      timberPost(r,x,0,126,9);
      for(const y of [0,11,22])course(r,x-11,y,31,11,x+y);
    }
    beam(r,12,120,155,12);
    for(const x of [29,132]){
      const h=x===29?73:42;
      for(let j=0;j<h;j+=6){
        r(x,120-j,4,7,ink);r(x+1,121-j,1,4,sun);
      }
      beam(r,x-6,119-h,18,7);
    }
    wheel(r,85,125);
  }
  if(plan.id===197){
    // The broken statue leans into the wind above the royal terraces.
    const r=paint(70,26,10,23);
    for(let j=0;j<374;j++){
      const u=148-Math.floor(j*.14),w=30-Math.floor(j/28);
      r(u-w,j,w*2,1,ink);
      r(u-w+2,j,w,1,j%33<3?rust:sun);
      r(u+1,j,w-3,1,j%33<3?shadow:rust);
    }
    for(let j=0;j<50;j++){
      const u=96-Math.floor(j*.14),w=40-Math.round(j*.35);
      r(u-w,374+j,w*2,1,ink);r(u-w+2,374+j,w*2-4,1,j%9<4?ochre:lapis);
    }
    course(r,74,359,38,44,3);cornice(r,67,399,54);
    for(const x of [79,99]){r(x,383,10,4,ink);r(x+2,384,4,2,gold);}
    r(91,349,7,28,lapis);
  }
  if(plan.id===198){
    pylon(39,26,10,2);
    const r=paint(42,26,8,10,-.87);
    for(let i=0;i<132;i++){
      const h=65-Math.round(Math.sqrt(132*132-(132-i)**2)*.49);
      r(i,220-h,1,h,shadow);r(i,218-h,1,4,sun);r(i,213-h,1,5,lapis);
    }
  }
  for(const [left,right,y] of plan.spans ?? []){
    const canal=plan.id===195,width=right-left,w=width*px;
    const r=paint((right+left)/2,-1,width,y-2,-1.23+y*.003);
    pier(r,w,(y-2)*px,canal);
    if(canal){
      const rim=paint((left+right)/2,y-1,width,1,ROCK_FRONT+.04);
      for(let u=6;u<w-12;u+=33)course(rim,u,0,Math.min(w-u-6,33),19,u);
      for(let u=7;u<w-20;u+=54)for(let k=0;k<19;k++)
        rim(u+Math.floor(k*.55)+Math.round(Math.sin(k*.6)*2),k,2,1,ink);
    }
  }
}
