import type * as T from 'three';
import {panel} from './woodland-art.ts';
import {ART_PIXELS} from './render-scale.ts';
import {type Brush,beam,binding,lashing,timberPost} from './timber-art.ts';

const ink='#201227',iron='#403049',brass='#cf7837',gold='#ffbc58',glint='#ffe69c';

// A twisted cable with an optional sag. Plot once on the same grid as the sail.
function stay(r:Brush,x:number,y:number,u:number,v:number,sag=0){
  const n=Math.max(Math.abs(x-u),Math.abs(y-v));
  for(let i=0;i<=n;i++){
    const t=i/n,a=x+(u-x)*t,b=y+(v-y)*t-4*t*(1-t)*sag;
    r(a-1,b-1,3,3,ink);
    r(a,b,1,1,i%6<3?'#ac6239':'#673232');
  }
}

function skullMark(r:Brush,x:number,y:number){
  const skull=[
    '....#######....','..###########..','.#############.',
    '###############','###...###...###','##....###....##',
    '##....###....##','###..##.##..###','.#####...#####.',
    '..###########..','....#.#.#.#....','....#.#.#.#....'
  ];
  for(const [j,row] of skull.entries())for(let i=0;i<row.length;i++)
    if(row[i]==='#')r(x+i-7,y+6-j,1,1,j<8?'#fff0c1':'#dfa368');
}

// Reuse the curved cloth for the small sailboats and the three square sails.
export function canvasSail(r:Brush,cx:number,top:number,half:number,height:number,blue=false){
  const cloth=blue ? ['#191839','#242757','#254589','#2664b0','#3d8bce','#77c1ec'] :
    ['#350f29','#5e1531','#891c36','#ac2639','#d64041','#f5714a'];
  for(let j=0;j<height;j++){
    const t=j/height,bulge=Math.floor(half*.12*Math.sin(Math.PI*t)),width=half+bulge;
    for(let i=-width;i<=width;i++){
      const u=i/width,v=top-j-Math.round((1-u*u)*height*(.018+.12*t*t));
      const fold=(u+1)*4,crease=fold-Math.floor(fold);
      const dip=Math.abs(crease-.5)*2;
      const light=.63-.2*u-.31*t-.38*dip*dip+.18*Math.sin(t*4.2)
        -.13*Math.cos(Math.floor(fold)*2.67)+.13*Math.sin((u+1)*50+t*3);
      let color=cloth[Math.max(1,Math.min(5,Math.round(2+light*4)))];
      if(crease*half<4)color=cloth[1];
      if(half>80 && crease*half>=4 && crease*half<8 && j%6<3)color=cloth[5];
      if(half>80 && j===height-11 && (i+width)%7<4)color=brass;
      if(j<5 || j>height-7)color=cloth[1];
      if(j===height-5 || j===4 || width-Math.abs(i)===4)color=brass;
      if(j===height-4 || width+i===3)color=gold;
      if(j<2 || j>=height-2 || width-Math.abs(i)<2)color=ink;
      r(cx+i,v,1,2,color);
    }
  }
}

function mast(r:Brush,x:number,top:number,main:boolean){
  const yard=top-76;
  timberPost(r,x,183,top-178,23);
  for(const y of [212,222,273,yard-21,yard+28,top-6])binding(r,x-14,y,28);
  for(const y of [191,199,254,262,yard+10])lashing(r,x-15,y,30);
  for(const side of [-1,1]){
    stay(r,x,top-10,x+side*144,yard,12);
    stay(r,x+side*145,yard,x+side*184,211,12);
    // A fan of shrouds is tied to the rail, behind the cloth.
    for(let i=0;i<3;i++)stay(r,x+side*8,yard,x+side*(45+22*i),217);
    for(let y=233;y<yard-112;y+=12){
      const f=(yard-y)/(yard-217);
      r(x+(side>0?8+37*f:-8-81*f),y,Math.round(44*f),2,'#432135');
    }
  }
  canvasSail(r,x,yard-4,main?130:116,main?160:136);
  // A warm ivory skull and crossed spars on the flagship's crimson canvas.
  if(main){
    const y=yard-91;
    for(const side of [-1,1])for(let i=-41;i<=41;i++){
      const v=y+side*i*.58;
      r(x+i,v-4,2,9,'#77192b');r(x+i,v-2,2,5,'#ffc270');
      if(Math.abs(i)>37)r(x+i,v-5,3,11,glint);
    }
    r(x-17,y-8,34,17,'#701a2d');
    skullMark((a,b,w,h)=>r(x+3*a-3,y+3*b-3,w*3+6,h*3+6,'#701a2d'),0,0);
    skullMark((a,b,w,h,c)=>r(x+3*a,y+3*b,w*3,h*3,c),0,0);
  }
  beam(r,x-151,yard-4,302,13);
  for(let i=-132;i<=132;i+=33)lashing(r,x+i-6,yard-2,12);
  for(let k=0;k<102;k++){
    const v=top-40+Math.round(4*Math.sin(k*.084));
    const cut=k>74?Math.round((k-74)*.47):0;
    r(x-k-8,v+cut,1,43-2*cut,ink);
    r(x-k-8,v+cut+3,1,37-2*cut,k<30||k>72?'#362139':'#25162e');
    r(x-k-8,v+40-cut,1,2,'#805053');
  }
  skullMark((a,b,w,h,c)=>r(x-51+2*a,top-20+2*b,w*2,h*2,c),0,0);
}

export function flagship(root:T.Group){
  // The deck line is at y=29. Keep all dressing behind combat and pickups.
  const {rect:r}=panel(root,75,20,-.52,48,30,ART_PIXELS);
  for(let j=0;j<165;j++){
    const d=Math.round((165-j)**2/230)+Math.max(0,Math.floor((140-j)*.46));
    r(25+d,j,994-2*d,1,ink);
    r(30+d,j,984-2*d,1,['#32172a','#532135','#6d2934','#823834'][Math.min(3,Math.floor(j/38))]);
    if(j%13===0)r(30+d,j,984-2*d,2,'#38162b');
  }
  for(let u=57;u<1004;u+=47){
    r(u,110,7,30,ink);r(u+1,110,4,30,'#4e2837');
    r(u+2,112,2,2,brass);
  }
  beam(r,45,125,956,9);
  stay(r,213,504,572,595,59);stay(r,572,595,861,509,44);
  mast(r,213,514,false);mast(r,572,607,true);mast(r,861,519,false);
  for(let u=63;u<1006;u+=47){
    timberPost(r,u,189,39,10);
    binding(r,u-7,219,14);
  }
  beam(r,57,211,953,8);
  for(let u=63;u<1006;u+=188){
    for(let j=-9;j<=9;j++){
      const d=Math.round(Math.sqrt(90-j*j));
      r(u-d,215+j,2*d+1,1,ink);
      r(u-d+2,215+j,2*d-3,1,j>4?gold:j<0?'#87422e':brass);
    }
    r(u-4,212,9,7,ink);r(u-3,215,7,3,iron);r(u-4,221,6,1,glint);
    lashing(r,u-9,199,18);
  }
  // The quarterdeck is braced against the solid stern, clear of the jet pack.
  for(const x of [886,939,992]){
    for(const dir of [-1,1])for(let i=0;i<36;i++){
      const u=x+i*dir,v=340+Math.round(i*.95);
      r(u,v,1,14,ink);r(u,v+2,1,9,'#723337');r(u,v+9,1,2,brass);
    }
    timberPost(r,x,190,195,17);
    for(const y of [213,339,367])binding(r,x-11,y,22);
  }
  beam(r,836,368,174,12);
}

// A capstan and chain drive a timber shutter on a fixed deck pin.
export function deckBarricade(root:T.Group,x:number){
  const px=ART_PIXELS;
  const {rect:r}=panel(root,x+1,27,.56,4,2,px);
  const pivot=3*px;
  timberPost(r,px,0,26,12);
  for(let u=px;u<pivot;u+=6){
    r(u,6,6,4,ink);r(u+1,7,4,2,iron);r(u+1,9,3,1,'#b79ca0');
    r(u+4,7,3,1,brass);
  }
  beam(r,7,0,71,6);
  const winch=panel(root,x,27+5/px,.61,30/px,30/px,px);
  const hub=(paint:Brush,u:number,v:number,radius:number,color:string)=>{
    for(let j=-radius;j<=radius;j++){
      const d=Math.round(Math.sqrt(radius*radius-j*j));
      paint(u-d,v+j,d*2+1,1,color);
    }
  };
  const wheel=winch.rect;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    for(let d=0;d<13;d++){
      const u=15+d*Math.cos(a),v=15+d*Math.sin(a);
      wheel(u-2,v-2,5,5,ink);wheel(u-1,v-1,3,3,brass);wheel(u-1,v,2,1,gold);
    }
  }
  for(const [size,color] of [[11,ink],[10,brass],[9,gold],[8,ink],[7,iron],[5,ink],[4,'#c13432'],[2,'#ff8040']] as const)
    hub(wheel,15,15,size,color);
  wheel(13,17,3,1,glint);

  // The local origin stays on the hinge as the board swings through 90°.
  const gate=panel(root,x+2,27+10/px,.68,20/px,76/px,px);
  gate.mesh.geometry.translate(0,32/px,0);
  gate.mesh.position.y-=38/px;
  const g=gate.rect;
  timberPost(g,10,0,76,18);
  g(9,4,1,70,'#421d2a');g(10,4,1,70,'#cd6932');
  for(const y of [12,35,60,69])binding(g,0,y,20);
  for(const y of [18,43]){
    for(let j=0;j<15;j++){
      const u=2+Math.floor(j*.8);
      g(u,y+j,5,1,ink);g(u+1,y+j,3,1,'#765164');g(u+1,y+j,1,1,'#c18260');
    }
  }
  const base=panel(root,x+2,27,.72,30/px,22/px,px).rect;
  for(let j=0;j<12;j++){
    const u=Math.floor(j*.48);
    base(u,j,30-2*u,1,ink);base(u+2,j+1,26-2*u,1,iron);
  }
  binding(base,0,0,30);
  for(const [size,color] of [[10,ink],[8,'#917181'],[7,iron],[6,ink],[5,brass],[3,gold]] as const)
    hub(base,15,10,size,color);
  base(12,12,4,1,glint);
  return (angle:number)=>{
    winch.mesh.rotation.z=-angle*2;
    gate.mesh.rotation.z=angle-Math.PI/2;
  };
}

export function cannonBattery(root:T.Group,ports:number[]){
  const left=ports[0]-4,width=ports[ports.length-1]+4-left;
  const {rect:r}=panel(root,left+width/2,24,-.52,width,9,ART_PIXELS);
  const w=width*ART_PIXELS;
  for(let y=0;y<164;y+=11){
    const d=Math.floor((164-y)**2/510);
    r(d,y,w-d*2,11,ink);
    for(let u=d+2;u<w-d-3;){
      const length=Math.min(w-d-u-2,64+(y*3+u)%33);
      r(u,y+1,length-1,10,y%2?'#592534':'#6c2c32');
      r(u,y+9,length-1,2,'#934332');r(u+3,y+3,Math.floor(length*.65),1,'#451c2d');
      u+=length;
    }
  }
  for(const x of ports){
    const u=(x-left)*ART_PIXELS;
    for(const d of [-53,53])timberPost(r,u+d,22,148,13);
    for(const [d,c] of [[43,ink],[40,'#944930'],[36,brass],[34,ink]] as const)
      r(u-d,88-d,d*2,d*2,c);
    for(let j=-31;j<=31;j++){
      const a=Math.round(Math.sqrt(961-j*j));
      r(u-a,88+j,2*a+1,1,j>16?'#816375':j>-8?iron:'#2e2035');
      if(Math.abs(j)<23){
        const b=Math.round(Math.sqrt(529-j*j));
        r(u-b,88+j,2*b+1,1,'#120d20');
      }
    }
    for(const d of [-38,35])for(const y of [52,122])r(u+d,y,4,4,gold);
    beam(r,u-44,132,88,11);
  }
  for(const y of [34,148,162])beam(r,0,y,w,11);
  for(let u=12;u<w;u+=39)timberPost(r,u,169,26,10);
  beam(r,6,184,w-12,7);
}
