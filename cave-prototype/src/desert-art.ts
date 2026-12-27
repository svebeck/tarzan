import * as T from 'three';
import {glow,noise} from './art.ts';
import type {OilFire} from './oil-fire.ts';
import {burialChamber} from './sun-tomb.ts';
import {depth} from './world-depth.ts';
import {WIDTH} from './generator.ts';
import {panel} from './woodland-art.ts';
import {windCenter,oilState,type DesertPlan} from './desert-maps.ts';

type Paint=ReturnType<typeof panel>['rect'];

// Gold leaf on the brow, alternating lapis and bronze bands on the headdress.
// Keep the recess darker than the live pharaoh and the drill pickup.
const mask=[
  '.........bbbbbbb.........',
  '......bbbgggygggbbb......',
  '.....bgyyclgyglcyygb.....',
  '....bgcaatcgygctaacgb....',
  '...bgtTtaatgygtaatTtgb...',
  '...bcgyyygggcgggyyygcb...',
  '..btcgggcccccccccgggctb..',
  '..bTaacgggcccccccggaaTb..',
  '..bcybcbbcccccbbbcgbycb..',
  '..btakkkkbcgcgbkkkkkatb..',
  '..bTacgcgkggycgkgcgcaTb..',
  '..bccbkkkbcgygcbkkkbccb..',
  '..btaccccgcgygccccccatb..',
  '..bTacccgcgcycgcccgcaTb..',
  '..bccbcgcgcbbbcgcgcbccb..',
  '..btacbggcccccggggbcatb..',
  '.bcTaacbgccbbbcggbcaaTcb.',
  '.btccgcgbcgcccgcbgcgcctb.',
  '.bTtaatcgbbcccbbgctaatTb.',
  '.bggccgcgggtttgggcgccggb.',
  'bbtTtttacgctatcgcatttTtbb',
  'bccccccbtgctatcgtbccccccb',
  'bgggggbctgctgtcgtcbgggggb',
  '.bttttbctgcbgbcgtcbttttb.',
  '..bgggcttagggggattcgggb..',
  '...bbbggcttaaattcggbbb...',
  '......bbggctttcggbb......',
  '........bbgggggbb........'
];
const enamel:Record<string,string>={
  k:'#211228',b:'#4d2231',c:'#a65332',g:'#d88a3a',y:'#ffcd68',
  t:'#123144',T:'#175066',a:'#267b86',l:'#57ae9b'
};

function sanctuary(root:T.Group,room:DesertPlan['ruins'][number],ladderX?:number) {
  const {left,right,y,height,enclosed}=room;
  const w=(right-left)*16,h=height*16;
  const {rect:r}=panel(root,(left+right)/2,y-.5,-1.34,right-left,height+1,16);
  const gold='#efac45',edge='#2b1326',blue='#26818a';
  if(enclosed) {
    r(0,0,w,h+16,'#160e20');
    for(let j=0;j<h+16;j+=10) for(let i=-(j%20?12:0);i<w;i+=24) {
      const worn=noise(i,j);
      r(i,j,23,9,worn>.5?'#382030':'#432435');
      r(i+1,j+8,21,1,'#563040');r(i,j+1,1,7,'#4d293c');
      r(i+1,j,22,1,'#281629');
      if(worn>.55){
        const chip=Math.floor(noise(i+2,j)*17);
        r(i+chip,j+7,4,2,'#321d30');r(i+chip+2,j+6,3,1,'#5d3441');
        r(i+chip+3,j+4,2,2,'#351c2d');
      }else r(i+3,j+6,7,1,'#4c2835');
    }
    for(let x=48;x<w;x+=96) {
      // A recessed, gold-edged burial niche with a striped funerary mask.
      if(ladderX!==undefined && Math.abs(left+x/16-ladderX)<2)continue;
      for(let j=0;j<20;j++){
        const d=Math.round(19*Math.sqrt(1-(j/20)**2));
        r(x-d,48+j,2*d+1,1,'#693341');
        r(x-d+1,48+j,2*d-1,1,edge);
        if(d>3 && j<17)r(x-d+3,48+j,2*d-5,1,'#140c1c');
      }
      r(x-19,6,39,42,edge);r(x-16,6,33,42,'#140c1c');
      for(const side of [-1,1]){
        r(x+side*18,9,1,39,'#703440');
        r(x+side*17,42,1,6,'#ac5934');
      }
      for(let j=0;j<31;j++){
        const d=7+Math.floor(j/6);
        r(x-d,8+j,d*2+1,1,'#492332');
        r(x-d+1,8+j,d*2-2,1,j%5===0 ? '#945038' : '#753536');
        r(x-d+1,8+j,2,1,'#a85b33');
      }
      r(x-3,9,7,25,edge);r(x-2,10,5,24,'#1c4d59');
      for(let j=12;j<31;j+=6){
        r(x-1,j,3,1,gold);r(x,j+1,1,3,'#c87339');
        r(x+1,j+2,1,1,blue);
      }
      mask.forEach((row,j)=>{
        for(let i=0;i<row.length;i++)if(row[i]!=='.')r(x-12+i,56-j,1,1,enamel[row[i]]);
      });
      r(x-14,6,29,4,edge);r(x-13,9,27,1,'#be6c36');
      r(x-11,7,22,1,'#7a3d37');
    }
  }
  const span=Math.max(2,Math.round(w/107));
  for(let i=0;i<=span;i++) {
    const x=12+Math.round((w-24)*i/span);
    const broken=!enclosed && i%3===1;
    const top=broken?Math.round(h*(.32+.33*noise(i,left))):h;
    for(let j=0;j<top;j+=11) {
      const d=7+Math.floor(4*(1-j/h)),wear=noise(j,i)>.8?2:0;
      r(x-d,j,2*d,11,edge);
      r(x-d+1+wear,j+1,2*d-3-wear,10,enclosed?'#733544':'#a45137');
      r(x-d+1+wear,j+1,3,10,enclosed?'#a95b3a':'#e18841');
      r(x+d-4,j+1,3,10,'#542235');
      r(x-d+2+wear,j+9,2*d-6-wear,1,enclosed?'#864046':'#c26533');
      r(x-d+4+wear,j+1,1,8,'#642636');
      r(x+d-5,j+1,1,8,enclosed?'#623242':'#813336');
      const rune=j/11%3;
      r(x-2,j+3,5,1,'#502131');
      r(x-1+rune,j+4,1,4,'#502131');
      r(x-1,j+6,3,1,'#502131');r(x-1,j+5,3,1,'#9b4c39');
      if(!rune){
        r(x-d,j,2*d,3,edge);r(x-d+1,j+1,2*d-2,1,'#c97e40');
      }
    }
    if(!broken) {
      r(x-15,top-5,30,9,edge);r(x-14,top-2,28,3,blue);
      r(x-12,top-4,24,2,gold);
      if(i<span && (enclosed || (i+1)%3!==1)) {
        const len=Math.ceil((w-24)/span);
        r(x,h+3,len,12,edge);r(x,h+5,len,2,gold);r(x,h+8,len,6,'#803735');
        for(let u=4;u<len-3;u+=10) r(x+u,h+9,6,4,blue);
      }
    }
    r(x-13,5,26,10,edge);r(x-12,12,24,2,'#c78342');r(x-10,8,20,3,'#883d37');
    r(x-11,15,22,3,edge);r(x-10,16,20,1,blue);
    r(x-12,11,24,1,'#844232');r(x-10,10,20,1,'#c06a39');
    for(let i=-9;i<10;i+=4)r(x+i,8,2,2,edge);
  }
}

// The same recessed masonry as the story ruins. Keep the four panels
// behind the cuttable walls so excavation reveals the old burial niches.
export function sunTombArt(root:T.Group) {
  for(const [left,right,y,height,ladderX] of [[318,333,77,11,321],[333,350,77,9],[350,361,74,14,351],[361,383,79,10,367]]){
    sanctuary(root,{left,right,y,height,enclosed:true},ladderX);
  }
  const floor=burialChamber.y-depth;
  sanctuary(root,{left:361,right:382,y:floor,height:10,enclosed:true},367);
  const {rect:r}=panel(root,burialChamber.x,floor+3.6,-.81,8,4,16);
  const gold='#e8a343',ink='#271126';
  for(const side of [-1,1])for(let i=0;i<55;i++){
    const u=64+i*side,v=20+Math.floor(i*i/130);
    r(u,v,1,14,ink);
    r(u,v+2,1,10,i%6===0 ? '#10333f' : '#216570');
    r(u,v+6,1,2,'#44a596');
    r(u,v+11,1,2,gold);
  }
  for(const [radius,tone] of [[19,ink],[17,gold],[14,'#923430'],[11,'#cc4723'],[8,'#ffb234']] as const){
    for(let i=-radius;i<=radius;i++){
      const h=Math.round(Math.sqrt(radius*radius-i*i));
      r(64+i,29-h,1,2*h+1,tone);
    }
  }
  r(60,33,7,2,'#fff09a');r(58,30,3,3,'#fff09a');
}

// Low-resolution canvas strips keep particles on the same pixel grid as the
// terrain. Only animate visible strips and keep their phase on physics time.
function strip(root:T.Group,x:number,y:number,z:number,width:number,height:number,opacity:number) {
  const {rect,mesh}=panel(root,x,y,z,width,height,16);
  const map=mesh.material.map!,canvas=map.image as HTMLCanvasElement;
  const ctx=canvas.getContext('2d')!;
  mesh.material.transparent=true;mesh.material.opacity=opacity;
  mesh.material.depthWrite=false;mesh.material.alphaTest=.01;
  return {mesh,rect,clear() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    map.needsUpdate=true;
  }};
}

function flames(r:Paint,x:number,h:number,t:number) {
  for(let j=0;j<h;j++) {
    const a=x+Math.sin(j*.32+t)*2,d=Math.ceil(4*(1-j/h));
    r(a-d,j+1,d*2,1,j>h*.64?'#ff8b21':'#df381e');
    if(d>1) r(a-d+1,j+1,d,1,j<h*.35?'#fff095':'#ffaf26');
  }
}

// Reuse the desert flame palette. Allocate sheets only for visible
// burning tiles and reuse them when the player moves to another seam.
export function oilFireView(texture:T.Texture){
  const root=new T.Group();
  function create(){
    const sheet=strip(root,0,-.16,1.08,2,2,.97);
    const halo=glow(texture,0xff6114,2.9,2.6,0,.4,.7,.5);
    root.add(halo);
    return {...sheet,halo,tick:-1,index:-1};
  }
  const pool:ReturnType<typeof create>[]=[];
  return {root,update(oil:OilFire,x:number,y:number,time:number){
    let used=0,nearby=false;
    const tick=Math.floor(time*18);
    for(const tile of oil.tiles.values()){
      if(!tile.age || Math.abs(tile.x-x)>32 || Math.abs(tile.y-y)>22)continue;
      const fire=tile.age>0;
      if(fire && Math.hypot(tile.x-x,tile.y-y)<8)nearby=true;
      const view=pool[used] ??= create();
      used++;
      const {mesh,halo,rect:r}=view;
      mesh.visible=halo.visible=true;
      if(view.tick===tick && view.index===tile.index)continue;
      view.tick=tick;view.index=tile.index;
      mesh.position.x=halo.position.x=tile.x;
      mesh.position.y=tile.y+1;
      halo.position.y=tile.y+.32;
      view.clear();
      const phase=tick*.56+tile.x;
      halo.material.opacity=(fire ? .5 : .31)+.11*Math.sin(phase);
      if(fire){
        r(8,0,16,3,'#e4451b');
        for(let i=10;i<24;i+=6)flames(r,i,10+Math.floor(11*noise(tile.x+i,tick)),phase+i*1.48);
        r(9,1,14,1,'#ffb234');
      }else{
        r(8,0,16,2,'#ff802c');
        for(let i=0;i<6;i++){
          const h=2+(tick*3+i*7)%21;
          const u=15+(i%2 ? 1 : -1)*(5+h*.35+2*Math.sin(phase+i));
          r(u,h-2,2,3,'#ff701d');r(u,h,2,2,'#fff78b');
        }
      }
    }
    for(let i=used;i<pool.length;i++)pool[i].mesh.visible=pool[i].halo.visible=false;
    return nearby;
  }};
}

export function takeoffMarkers(root:T.Group,markers:readonly {takeoff:number;top:number;direction:number}[]) {
  for(const {takeoff,top,direction} of markers) {
    const {rect:r,mesh}=panel(root,takeoff,top-.12,.75,3.2,1.3,16);
    mesh.scale.x=direction;
    r(0,0,51,3,'#562135');r(1,1,49,2,'#ffc752');
    for(let i=0;i<3;i++) for(let j=-6;j<=6;j++) {
      const u=i*15+10-Math.abs(j);
      r(u-2,11+j,9,1,'#37132e');r(u,11+j,5,1,j>1?'#fff39c':'#ff9b20');
    }
  }
}

export function quicksandArt(root:T.Group,left:number,right:number,y:number){
  const x=(left+right)/2,width=right-left,w=width*16;
  const sheet=strip(root,x,y-4.12,1.64,width,4.6,.89);
  const r=sheet.rect;
  return {x,radius:width/2,paint(t:number) {
    sheet.clear();
    r(0,0,w,59,'#784029');
    for(let i=0;i<w;i++) {
      const d=i-w*.5;
      const lip=67+Math.round(Math.sin(Math.abs(d)*.24+t*4)-4*Math.exp(-d*d/110));
      r(i,12,1,lip-12,'#aa5729');r(i,43,1,lip-43,'#c5732b');
      r(i,lip-7,1,7,'#eca033');r(i,lip-2,1,2,'#ffdb68');
      if((Math.floor(Math.abs(d)+t*18)%16)<6) r(i,lip-5,1,1,'#8e4222');
    }
    for(let i=0;i<w;i++) {
      const u=(noise(i,2)*w+t*(i%2?7:-7)+w*1000)%w;
      r(u,5+noise(i,8)*49,2+i%4,1,i%3?'#8f4728':'#e69740');
    }
    for(let i=0;i<6;i++) {
      const f=(t*1.1+i*.36)%1;
      r(noise(i,7)*w,65+Math.sin(f*Math.PI)*4,2,2,'#ffe291');
    }
  }};
}

export function desertArt(root:T.Group,plan:DesertPlan) {
  if(plan.jumps) takeoffMarkers(root,plan.jumps);
  for(const [x,y] of plan.markers ?? []) {
    const {rect:r}=panel(root,x,y+.5,-.4,1.6,2,16);
    r(1,2,24,29,'#34172b');r(3,4,20,25,'#995129');
    r(10,12,6,14,'#ffe57d');
    for(let u=-8;u<=8;u++) r(13+u,6+Math.abs(u),1,4,'#ffe57d');
  }
  // The runways span open air, even on tiers below the usual dune line.
  if(!plan.jumps) {
    const {rect:stone}=panel(root,WIDTH/2,11,-1.6,WIDTH,15,12);
    stone(0,0,WIDTH*12,180,'#261323');
    for(let y=0;y<180;y+=9) {
      for(let x=y%2?-12:0;x<WIDTH*12;x+=24) {
        const shade=y>153?'#864332':y>117?'#5c2c2d':'#422230';
        stone(x,y,23,8,shade);
        stone(x+1,y+7,21,1,y>153?'#b76637':'#713739');
        if(noise(x,y)>.4) stone(x+3,y+3,4,1,'#371728');
      }
    }
  }
  for(const ruin of plan.ruins) sanctuary(root,ruin);
  const animations:{x:number;radius:number;paint:(t:number)=>void}[]=[];
  for(const {left,right,y} of plan.sand)animations.push(quicksandArt(root,left,right,y));
  for(const oil of plan.oil) {
    const {left,right,y}=oil,x=(left+right)/2,width=right-left,w=width*16;
    const sheet=strip(root,x,y-.22,1.61,width,2,.97);
    const r=sheet.rect;
    animations.push({x,radius:width/2,paint(t) {
      sheet.clear();
      r(0,0,w,7,'#140e24');r(1,6,w-2,1,'#7954ab');
      for(let i=0;i<w;i+=14) {
        const u=i+Math.sin(i+t*2)*3;
        r(u,3,8,1,'#4e3381');r(u+3,4,5,1,'#41c3b4');r(u+6,5,3,1,'#ed85af');
      }
      const state=oilState(oil,t);
      if(state==='fire') {
        r(0,4,w,4,'#e4451b');
        for(let i=3;i<w;i+=6) flames(r,i,14+Math.floor(8*noise(i,Math.floor(t*12))),i+t*9);
      } else if(state==='sparks') {
        r(0,6,w,2,'#ff802c');
        for(let i=0;i<w;i+=7) r(i+Math.sin(t*7+i)*2,7+((t*20+i)%14),2,3,'#ffdb5e');
      }
    }});
  }
  for(const wind of plan.winds) {
    const h=wind.height*16;
    const sheet=strip(root,wind.x,wind.y,-.08,6,wind.height,.76);
    const r=sheet.rect;
    animations.push({x:wind.x,radius:5,paint(t) {
      sheet.mesh.position.x=windCenter(wind,t);
      sheet.clear();
      for(let i=0;i<34;i++) {
        const v=(i*h/34+t*43)%h;
        const size=10+24*v/h,cx=48+Math.sin(v*.07-t*4)*6;
        for(let u=-size;u<size;u++) {
          const a=u/size;
          const phase=Math.asin(a)+t*8+i*2;
          if(Math.sin(phase)<-.4) continue;
          r(cx+u,v+a*4-4*Math.sqrt(1-a*a),2,i%5===0?3:1,
            Math.sin(phase)>.6?'#fff4bd':i%2?'#edac4a':'#ae5d30');
        }
        const dust=t*6+i*7;
        r(cx+Math.sin(dust)*(size+8),v,2+i%3,2,i%3?'#e98b39':'#78392c');
      }
    }});
  }
  let frame=-1;
  return (time:number,cx:number,hw:number)=>{
    const tick=Math.floor(time*18);
    if(frame===tick) return;
    frame=tick;
    for(const a of animations) if(Math.abs(cx-a.x)<hw+a.radius+1) a.paint(time);
  };
}
