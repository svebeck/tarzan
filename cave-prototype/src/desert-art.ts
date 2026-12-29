import * as T from 'three';
import {glow,noise} from './art.ts';
import type {OilFire} from './oil-fire.ts';
import {burialChamber} from './sun-tomb.ts';
import {depth} from './world-depth.ts';
import {WIDTH,ridge} from './generator.ts';
import {ART_PIXELS} from './render-scale.ts';
import {desertLandmarks} from './desert-landmarks.ts';
import {panel} from './woodland-art.ts';
import {bays,crossingLadders,niches,RELEASE,sunGalleries,type Opening} from './sarcophagi.ts';
import type {Ladder} from './woodlands.ts';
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

function gildedLid(r:Paint,x:number){
  const gold='#efac45',edge='#2b1326',blue='#26818a';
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
}

// The static room texture stays cached. Only opened lids need an overlay,
// and a settled one keeps its last frame until the game changes.
export function sarcophagusViews(root:T.Group){
  function create(){
    const {mesh,rect:r}=panel(root,0,-.5,-1.325,2.5,4,16);
    const base=mesh.position.y,texture=mesh.material.map!;
    const ctx=(texture.image as HTMLCanvasElement).getContext('2d')!;
    let last=-1;
    return (site?:Opening)=>{
      mesh.visible=!!site;
      if(!site)return;
      mesh.position.x=site.x;mesh.position.y=base+site.y;
      const frame=site.released?24:Math.floor(site.age/RELEASE*23);
      if(last===frame)return;
      last=frame;
      ctx.clearRect(0,0,40,64);
      texture.needsUpdate=true;
      const t=frame/23,open=Math.min(1,Math.max(0,(t-.32)/.62));
      // Recess, wrapped silhouette and two amber eyes behind the seal.
      r(7,10,27,47,'#140c1c');
      r(11,11,19,29,'#251321');r(13,11,15,30,'#1c1020');
      if(!site.released){
        r(15,10,11,15,'#482b35');r(16,25,9,10,'#785044');
        for(let i=0;i<8;i++)r(16+i%2,12+i*3,8,1,'#a66846');
        r(16,28,9,3,'#201323');
        for(const x of [17,22])r(x,29,2,1,'#ffc056');
      }
      // Foreshorten the mask around its left hinge, snapping to art pixels.
      const squeeze=Math.cos(open*1.39);
      const hinge=8+(frame<8?frame%3-1:0);
      const u=(x:number)=>hinge+Math.round((x+12)*squeeze);
      const edge=Math.round(open*5);
      if(edge){
        r(hinge-edge,10,edge+2,43,'#542431');
        r(hinge-edge+1,11,1,41,'#a65834');
        for(const y of [12,34,48])r(hinge-edge,y,edge+2,2,'#d08a40');
      }
      if(squeeze>.33)gildedLid((x,y,w,h,color)=>r(u(x),y,u(x+w)-u(x),h,color),0);
      else {
        r(hinge,10,4,43,'#873939');r(hinge,11,1,40,'#d08a40');
        r(hinge-1,35,6,16,'#184055');r(hinge,36,3,14,'#28787c');
        for(let y=36;y<=52;y+=4)r(hinge-1,y,6,1,'#da913c');
        r(hinge+1,52,2,2,'#ffcb64');
      }
      if(frame<10)for(const x of [15,22]){
        r(x,46,4,2,'#ee621c');r(x+1,47,2,1,'#fff797');
      }
      if(!site.released)for(let i=0;i<18;i++){
        const fall=t*1.4-noise(i,7)*.55;
        if(fall>0 && fall<1)r(9+noise(i,5)*23,56-fall*fall*45,1+i%2,1,i%3?'#d18b4d':'#fff097');
      }
      r(6,6,29,4,'#2b1326');r(7,9,27,1,'#be6c36');r(9,7,22,1,'#7a3d37');
    };
  }
  const views:ReturnType<typeof create>[]=[];
  return (sites?:readonly Opening[])=>{
    while(views.length<(sites?.length??0))views.push(create());
    for(let i=0;i<views.length;i++)views[i](sites?.[i]);
  };
}

function sanctuary(root:T.Group,room:DesertPlan['ruins'][number],ladders:readonly number[]=[]) {
  const {left,right,y,height,enclosed}=room;
  const w=(right-left)*16,h=height*16;
  const edge='#2b1326';
  if(enclosed) {
    const {rect:r}=panel(root,(left+right)/2,y-.5,-1.34,right-left,height+1,16);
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
    for(const center of niches(room,ladders)){
      const x=(center-left)*16;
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
      gildedLid(r,x);
      r(x-14,6,29,4,edge);r(x-13,9,27,1,'#be6c36');
      r(x-11,7,22,1,'#7a3d37');
    }
  }
  colonnade(root,room,bays(room));
}

// Incised signs down the sunlit face of each shaft. The lower lip
// catches the light even where the pigment is gone.
const carvings=[
  ['..###..','.##.##.','.##.##.','..###..','...#...','#######','...#...','...#...','...#...'],
  ['..####.','.#...##','##.#..#','#######','..#..#.','..#.#..','..##...'],
  ['#..#..#','##.#.##','.#####.','..###..','...#...','...#...','.#####.'],
  ['..###..','.##.##.','##.#.##','##...##','.##.##.','..###..'],
  ['###....','.##....','..##..#','..#####','..####.','..#.#..','..#.#..','.##.##.'],
  ['.......','#######','.#####.','..###..','.......','.#..#..','#.##.##'],
];

function colonnade(root:T.Group,room:DesertPlan['ruins'][number],count:number){
  const {left,right,y,height,enclosed}=room;
  const w=(right-left)*ART_PIXELS,h=height*ART_PIXELS;
  const {rect:r}=panel(root,(left+right)/2,y-1,-1.31,right-left,height+2,ART_PIXELS);
  const axis=(i:number)=>ART_PIXELS+Math.round((w-2*ART_PIXELS)*i/count);
  const broken=(i:number)=>!enclosed && i%3===1;
  const [ink,shade,rust,stone,sun,sand,glint,lapis,jade]=enclosed ?
    ['#271425','#421e31','#623042','#813d42','#a55440','#be7144','#dc984e','#202439','#26505a'] :
    ['#3d1c30','#632638','#8c3935','#ae5135','#d7733e','#eb994d','#ffc66b','#253044','#247780'];

  // Lintel stones stop where a support has fallen away.
  for(let i=0;i<count;i++){
    if(broken(i)||broken(i+1))continue;
    const a=axis(i)-16,b=axis(i+1)+16;
    r(a,h+14,b-a,19,ink);r(a+1,h+16,b-a-2,16,rust);
    r(a+1,h+18,b-a-2,11,lapis);r(a+1,h+30,b-a-2,2,sand);
    r(a+1,h+17,b-a-2,1,sun);
    for(let u=a+3;u<b-8;u+=10){
      r(u,h+21,7,7,jade);r(u+1,h+20,5,4,lapis);
      r(u+2,h+22,3,3,sun);r(u+3,h+23,1,2,glint);
      r(u+7,h+19,1,10,rust);
    }
  }

  for(let i=0;i<=count;i++){
    const x=axis(i),seed=left+i*13;
    const top=broken(i)?Math.max(58,Math.round(h*(.32+.33*noise(i,left)))+11):h-13;
    // Stepped mouldings wrap around the same rounded, side-lit stone.
    function band(v:number,d:number,n:number,face=stone,lit=sun){
      r(x-d,v,2*d,n,ink);
      r(x-d+1,v+1,2*d-2,n-2,shade);
      r(x-d+2,v+1,Math.floor(d*1.45),n-2,face);
      r(x-d+3,v+1,Math.floor(d*.52),n-2,lit);
      r(x-d+1,v+n-2,2*d-5,1,sand);
      r(x-d+2,v+n-2,d-2,1,glint);
    }
    const radius=(v:number)=>13-Math.floor(3*Math.max(0,v-32)/h);
    const base=41,shaft=top-base-(broken(i)?0:7);
    const drums=Math.max(1,Math.round(shaft/26));
    const joint=(j:number)=>base+Math.round(shaft*j/drums);
    for(let j=0;j<drums;j++){
      const v=joint(j),n=joint(j+1)-v;
      const d=radius(v),wear=noise(seed,v);
      r(x-d,v,d*2,n,ink);
      r(x-d+1,v,2*d-2,n,shade);
      r(x-d+1,v,d+6,n,rust);
      r(x-d+2,v,d+2,n,stone);
      r(x-d+3,v,d-6,n,sun);
      r(x-d+3,v,2,n,sand);
      r(x-d+6,v,1,n,stone);
      r(x+d-4,v,1,n,rust);
      r(x-5,v,1,n,rust);r(x+3,v,1,n,rust);
      if(j>0){
        r(x-d+1,v,2*d-2,1,shade);r(x-d+1,v+1,d+2,1,sun);
        r(x-d+2,v+1,5,1,glint);
      }
      const signs=n>=24?2:1;
      for(let index=0;index<signs;index++){
        const rows=carvings[(seed+j*2+index)%carvings.length];
        const high=v+1+Math.floor((n-2)*(index+.5)/signs+rows.length/2);
        for(const relief of [0,1])rows.forEach((row,line)=>{
          for(let k=0;k<row.length;k++)if(row[k]==='#')
            r(x-4+k,high-line+relief,1,1,relief?shade:sun);
        });
      }
      if(wear>.6){
        const u=x+(wear>.8 ? -d : d-4),cut=v+Math.floor(4+noise(v,seed)*8);
        r(u,cut,4,2,shade);r(u+1,cut-2,2,2,rust);
        r(u,cut-3,3,1,wear>.8?sand:stone);
      }
      for(let k=0;k<4;k++){
        const chip=v+2+Math.floor(noise(seed+k,v)*(n-5));
        r(x-d+2+k,chip,2,1,k%2 ? sun:stone);
        r(x+5+k,chip-1,2,1,k%2 ? stone:shade);
      }
    }
    if(broken(i)){
      // A sloping fracture with a sunlit top plane and a split down the face.
      const d=radius(top-1),dir=noise(seed,11)>.5?1:-1;
      for(let j=-d;j<d;j++){
        const s=j*dir;
        const lip=top+Math.floor((s+d)*.36)+(s>3?3:s<-4?2:0)+Math.floor(noise(seed,Math.floor(j/3))*3);
        r(x+j,top-1,1,lip-top+3,ink);
        if(j===-d || j===d-1)continue;
        r(x+j,top-1,1,lip-top,j<-5?sun:j<3?stone:j<7?rust:shade);
        r(x+j,lip-4,1,4,sand);r(x+j,lip,1,1,glint);
        r(x+j,lip-5,1,1,rust);
        if(noise(j,seed)>.55)r(x+j,lip-3,1,2,sun);
      }
      for(let j=0;j<21;j++){
        const u=x+dir*(j<7?Math.floor(j/2):j<12?1:Math.floor((j-10)/2));
        r(u,top+3-j,j<6?3:1,1,shade);r(u-1,top+3-j,1,1,sun);
      }
    }else{
      // Painted papyrus leaves flare out from a narrow gold collar.
      band(top-7,12,8,lapis,jade);
      for(let j=0;j<20;j++){
        const d=10+Math.floor(j*j/42),v=top+j;
        r(x-d,v,2*d,1,ink);r(x-d+1,v,d*2-2,1,lapis);
        for(const side of [-1,1]){
          const reach=Math.floor((d-2)*j/20);
          r(x+side*reach-1,v,3,1,side<0?sand:stone);
          r(x+side*Math.floor(reach*.56),v,1,1,jade);
        }
        const leaf=Math.min(5,Math.floor(j/2),19-j);
        r(x-leaf,v,2*leaf+1,1,jade);r(x-leaf,v,1,1,sand);
        if(j>2 && j<17)r(x,v,1,1,lapis);
      }
      band(top+19,21,8,rust,stone);
      r(x-17,top+21,34,3,lapis);
      for(let j=-14;j<=14;j+=4)r(x+j,top+21,2,3,jade);
      band(top+26,22,5);
      for(let j=-5;j<=5;j++){
        const d=Math.round(Math.sqrt(26-j*j));
        r(x-d-1,top+21+j,2*d+2,1,ink);
        if(d>1)r(x-d+1,top+21+j,2*d-2,1,j>0?sand:sun);
      }
      r(x-2,top+22,3,2,glint);
    }
    band(12,21,16,rust,stone);
    band(27,18,6);band(32,15,7,lapis,jade);
    for(let j=-10;j<=10;j+=5)r(x+j-1,34,2,3,sun);
    band(38,14,4);
  }
}

// The same recessed masonry as the story ruins. Keep the four panels
// behind the cuttable walls so excavation reveals the old burial niches.
export function sunTombArt(root:T.Group) {
  for(const room of sunGalleries)sanctuary(root,room,room.ladder===undefined?[]:[room.ladder]);
  const floor=burialChamber.y-depth;
  sanctuary(root,{left:361,right:382,y:floor,height:10,enclosed:true},[367]);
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
    // The thin violet meniscus and broken iridescent highlights distinguish
    // spilled oil from shale, even on a dark pool. Reuse the flame sheets.
    for(const tile of oil.slicks.values()){
      if(Math.abs(tile.x-x)>32 || Math.abs(tile.y-y)>22)continue;
      const view=pool[used] ??= create();
      used++;
      const {mesh,halo,rect:r}=view;
      mesh.visible=true;halo.visible=false;
      mesh.position.x=tile.x;
      mesh.position.y=tile.y+1;
      const slickKey=-tile.index-2;
      if(view.tick===tick && view.index===slickKey)continue;
      view.tick=tick;view.index=slickKey;
      view.clear();
      const h=Math.min(16,tile.units);
      const phase=tick+Math.floor(tile.x*7);
      if(tile.falling){
        r(13,1,6,14,'#140f21');r(14,3,2,11,'#44306a');
        r(15,9,1,4,'#9b95d0');r(17,0,1,2,'#7666ad');
      }else{
        r(8,0,16,h+1,'#130f24');
        r(8,h,16,1,'#534278');
        r(8+(phase%5),h,6,1,'#9876bd');
        r(17+(phase%3),h,3,1,'#54bdba');
        if(h>2)r(10,h-2,9,1,'#34245a');
      }
    }
    for(const group of [oil.tiles,oil.slicks])for(const tile of group.values()){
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
      const slick=oil.slicks.get(tile.index);
      const base=tile.y+(slick && !slick.falling ? Math.min(slick.units,16)/16 : 0);
      mesh.position.y=base+1;
      halo.position.y=base+.32;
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

// Only sanctuaries have masonry. The exposed cuts behind them follow a
// lower, uneven sandstone ridge that rises into the cave roofs.
function sandstone(root:T.Group,outline:DesertPlan['backRidge']) {
  const scale=16,bottom=11,top=Math.max(26,...(outline??[]).map(([,y])=>y))+1;
  const {rect}=panel(root,WIDTH/2,bottom,-1.6,WIDTH,top-bottom,scale);
  const crest=new Int16Array(WIDTH*scale).fill((25-bottom)*scale);
  if(outline)ridge(outline.map(([x,y])=>[x*scale,(y-bottom)*scale]),
    (x,y)=>{crest[x]=y;});

  const beds=[
    ['#331c2c','#412132','#4f2734','#572c39'],
    ['#432231','#5c2c36','#693438','#7d3b39'],
    ['#613038','#7d3c3a','#934937','#a85a40'],
    ['#864134','#a8583c','#be6941','#dd8c50']
  ];
  for(let x=0;x<crest.length;x++){
    const lip=crest[x]+Math.round(4*Math.sin(x*.078)+2*Math.cos(x*.17)+noise(x>>1,3)*2);
    // Offset fractures in each bed. Shallow tilted seams catch the sunset.
    let y=-8;
    for(let i=0;y<lip;i++){
      const bend=4*Math.sin(x*.042+i*.49)+2*Math.sin(x*.105+i*.31);
      const end=Math.min(lip,Math.round(i*13+5+bend+noise(x>>2,i)*2));
      const size=end-y,depth=lip-end;
      const tones=beds[depth<6?3:depth<23?2:depth<47?1:0];
      const joint=(x+i*29+Math.floor(bend*2))%53;
      rect(x,y,1,size,tones[1]);
      rect(x,y,1,Math.min(size,2+Math.floor(noise(x>>3,i)*3)),tones[0]);
      rect(x,end-3,1,3,tones[2]);
      if(depth===0||noise(x>>3,i+42)>.52)rect(x,end-1,1,1,tones[3]);
      if(joint<6)rect(x,end-3-joint,1,3,tones[0]);
      if(size>6 && noise(x,i)>.78)rect(x,y+5,1,1,tones[2]);
      y=end;
    }
  }
}

export function desertArt(root:T.Group,plan:DesertPlan,ladders:readonly Ladder[]=[],anchors:{group:T.Object3D;cell:number}[]=[]) {
  desertLandmarks(root,plan,anchors);
  if(plan.jumps) takeoffMarkers(root,plan.jumps);
  for(const [x,y] of plan.markers ?? []) {
    const {rect:r}=panel(root,x,y+.5,-.4,1.6,2,16);
    r(1,2,24,29,'#34172b');r(3,4,20,25,'#995129');
    r(10,12,6,14,'#ffe57d');
    for(let u=-8;u<=8;u++) r(13+u,6+Math.abs(u),1,4,'#ffe57d');
  }
  // The runways span open air, even on tiers below the usual dune line.
  if(!plan.jumps) sandstone(root,plan.backRidge);
  for(const ruin of plan.ruins)sanctuary(root,ruin,crossingLadders(ruin,ladders));
  const animations:{x:number;radius:number;paint:(t:number)=>void}[]=[];
  for(const {left,right,y} of plan.sand)animations.push(quicksandArt(root,left,right,y));
  for(const oil of plan.oil) {
    const {left,right,y}=oil,x=(left+right)/2,width=right-left,w=width*16;
    const sheet=strip(root,x,y-.22,1.61,width,2,.97);
    // Recessed burner grates remain visible after the oil runs out.
    const grate=panel(root,x,y-.32,.72,width,.35,ART_PIXELS).rect;
    grate(0,0,width*ART_PIXELS,7,'#2c1726');
    for(let i=0;i<width*ART_PIXELS;i+=11){
      grate(i,1,6,5,'#814137');grate(i,5,6,1,'#da8444');
      grate(i+2,1,3,2,'#432238');
    }
    const r=sheet.rect;
    animations.push({x,radius:width/2,paint(t) {
      sheet.clear();
      const drain=oil.drain ?? 0,edge=Math.round(drain*w/2);
      if(edge*2>=w)return;
      r(edge,0,w-2*edge,7,'#140e24');r(edge,6,w-2*edge,1,'#7954ab');
      for(let i=edge;i<w-edge-6;i+=14) {
        const u=i+Math.sin(i+t*2)*3;
        r(u,3,8,1,'#4e3381');r(u+3,4,5,1,'#41c3b4');r(u+6,5,3,1,'#ed85af');
      }
      if(drain>0){
        r(w/2-5,0,10,3,'#201125');
        return;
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
  if(plan.id===191){
    // Sand leaks out of the shovel cut until its supporting grain is gone.
    for(let x=27;x<31;x++){
      const leak=strip(root,x+.5,29,.76,1,2,.92);
      anchors.push({group:leak.mesh,cell:x+31*WIDTH});
      animations.push({x,radius:1,paint(t){
        leak.clear();
        for(let i=0;i<5;i++){
          const f=(t*1.35+x*.41+i*.23)%1;
          leak.rect(4+i*2+Math.sin(8*t+i)*2,31-31*f*f,1+i%2,1+i%2,i%2?'#ffde8a':'#d48236');
        }
      }});
    }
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
        // Bright grains accelerate up the centre and scatter near the lip.
        const f=(t*7/wind.height+i/34)%1;
        const u=48+Math.sin(i*37+t*4)*(6+26*f*f*f);
        const row=h*f*f;
        r(u,row,2,2,'#fff2a1');
        r(u,row-3,1,3,'#da7c35');
        const dust=t*6+i*7;
        r(cx+Math.sin(dust)*(size+8),v,2+i%3,2,i%3?'#e98b39':'#78392c');
      }
    }});
  }
  let frame=-1,previousDrain=0;
  return (time:number,cx:number,hw:number)=>{
    // The machinery camera runs while gameplay time is paused.
    const tick=Math.floor(time*18),drain=plan.oil[0]?.drain ?? 0;
    if(frame===tick && previousDrain===drain) return;
    frame=tick;previousDrain=drain;
    for(const a of animations) if(Math.abs(cx-a.x)<hw+a.radius+1) a.paint(time);
  };
}
