import * as T from 'three';
import {pixels} from './pixel-sheet.ts';
import { glow, noise } from './art.ts';
import { Material, WIDTH } from './generator.ts';
import { snapPixel as snap } from './render-scale.ts';
import { LAGOON_Y, trails, type Environment } from './environments.ts';
import type { StoryChapter } from './story.ts';
import { bearDen, cableArt, trailMarkers, woodlandArt, panel } from './woodland-art.ts';
import type {Zipline} from './woodlands.ts';
import {canopyArt} from './canopy-art.ts';
import type {Chute} from './watercourses.ts';
import type {Weather} from './weather.ts';
import {furnaceArt} from './flood-art.ts';
import {timberPost,lashing} from './timber-art.ts';
import {islandPiers} from './pier-art.ts';
import {islandArt} from './island-art.ts';
import {riverArt,jungleLandmarks} from './river-art.ts';
import {desertArt,takeoffMarkers} from './desert-art.ts';
import {galleon} from './world-boss-art.ts';
import { palmFronds, submergedPile } from './lagoon.ts';

type Prop='palm'|'reeds'|'fern'|'cactus'|'obelisk'|'lantern'|'mushrooms'|'torch'|'post'|'vine'|'chain'|'basket';
export type Brazier=(texture:T.Texture,x:number,seed:number)=>{fire:T.Object3D;light:T.Object3D;update:(time:number)=>void};

// Pixel silhouettes drawn once at the same scale as the miner. Coordinates
// are in whole pixels relative to the foot of the prop, positive Y up.
export function trailProp(kind:Prop,theme:Environment) {
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=144;
  const ctx=canvas.getContext('2d')!;
  function rect(x:number,y:number,w:number,h:number,c:string) {
    ctx.fillStyle=c;
    ctx.fillRect(64+Math.round(x),144-Math.round(y)-Math.round(h),Math.round(w),Math.round(h));
  }
  function line(x:number,y:number,u:number,v:number,c:string,size=1) {
    const n=Math.max(Math.abs(x-u),Math.abs(y-v),1);
    for(let i=0;i<=n;i++) rect(x+(u-x)*i/n,y+(v-y)*i/n,size,size,c);
  }
  const dark='#210f24',bark='#55232a',wood='#a4512a',gold='#ec9839',sun='#fff491';
  const green=['#08232c','#0a4739','#11714b','#64ad31','#c5dc42'];
  if(kind==='palm') {
    for(let y=0;y<85;y++) {
      const x=-9+23*(y/85)**1.6,w=12-Math.floor(y/15);
      rect(x,y,w,1,dark);
      rect(x+1,y,w-2,1,y%8===0 ? bark : wood);
      rect(x+1,y,2,1,bark);
      if(y%8<3) rect(x+3,y,w-3,1,gold);
    }
    for(const side of [-1,1]) for(let f=0;f<5;f++){
      const len=[26,43,59,48,30][f],rise=[39,31,20,7,-1][f];
      for(let j=0;j<len;j++){
        const t=j/len,x=16+t*side*len*.79,y=85+rise*t*(2-t)-[10,20,31,37,43][f]*t*t;
        const h=(3+10*Math.sin(t*Math.PI))*(j%8===2 ? .42 : 1);
        line(x,y,x+side*4,y-h,green[0],2);
        line(x,y+1,x+side*4,y-h+3,green[f%2+1],2);
        rect(x,y,2,2,green[f%2+3]);
      }
    }
    for(const x of [9,16,22]) {
      const y=x===16 ? 74 : 78;
      rect(x,y,7,8,dark);rect(x+1,y+2,5,5,bark);rect(x+3,y+5,3,2,gold);
    }
  } else if(kind==='fern') {
    // Layer low fronds over the upright leaves. The ribs catch the light,
    // with an uneven fringe of separate leaflets along each stem.
    for(const [reach,rise,fall] of [[-12,31,9],[7,32,5],[19,27,13],[-24,22,14],[25,18,14],[-9,19,6],[9,17,8]]){
      const dir=Math.sign(reach);
      for(let j=0;j<=24;j++){
        const t=j/24,x=reach*t,y=rise*t*(2-t)-fall*t*t;
        const len=Math.round((1-t)*5+Math.sin(Math.PI*t)*3);
        if(j%3===1){
          line(x,y,x+dir*len,y-len*.85,green[0],3);
          line(x,y+1,x+dir*len,y-len*.65,green[2],2);
          line(x,y,x-dir,y+len*.75,green[1],3);
          line(x+dir,y+1,x,y+len*.75,green[3],2);
        }
        rect(x,y,2,2,green[1]);rect(x,y+1,2,1,green[t>.62 ? 4 : 3]);
      }
    }
  } else if(kind==='reeds') {
    for(let i=0;i<23;i++){
      const x=noise(i,1)*18-9,dx=(noise(i,5)-.5)*41,h=7+noise(i,3)*17;
      for(let j=0;j<h;j++){
        const t=j/h,w=2;
        const u=x+dx*t*t;
        rect(u,j,w+1,1,green[0]);rect(u+1,j,w,1,green[t>.75 ? 4 : 1+i%3]);
      }
      if(i%5===1) {
        rect(x,h-1,1,11,green[3]);rect(x-1,h+7,3,7,bark);rect(x,h+10,1,4,gold);
      }
    }
  } else if(kind==='cactus') {
    function arm(x:number,y:number,w:number,h:number) {
      rect(x,y,w,h-2,dark);rect(x+2,y+2,w-4,h,dark);
      rect(x+1,y+1,w-2,h-4,green[1]);rect(x+3,y+1,w-6,h-1,green[2]);
      rect(x+w-4,y+2,2,h-5,green[3]);rect(x+w-3,y+6,1,h-11,green[4]);
      for(let i=4;i<h-4;i+=7) {
        rect(x+3,y+i,1,2,green[0]);rect(x+w-2,y+i+1,3,1,sun);
      }
    }
    arm(-21,16,19,10);arm(-21,18,10,26);
    arm(3,27,17,10);arm(12,30,10,22);arm(-7,0,14,63);
    for(const x of [-16,0,15]){
      const y=x===0 ? 62 : x<0 ? 43 : 51;
      rect(x-4,y,8,4,'#a7214c');rect(x-2,y+1,5,5,'#ff5961');rect(x,y+4,2,2,sun);
    }
  } else if(kind==='obelisk') {
    for(let y=0;y<82;y++){
      const w=y>68 ? Math.round((82-y)*.57) : 11-Math.floor(y/19);
      rect(-w,y,2*w+1,1,bark);rect(-w+1,y,w,1,wood);rect(0,y,w,1,gold);
      if(y>68 || y%19===3) rect(0,y,w+1,1,sun);
    }
    rect(-4,12,8,48,bark);rect(-3,13,6,46,'#184656');
    for(let y=18;y<57;y+=10) for(const side of [-1,1]) {
      line(0,y-4,3*side,y,gold);line(3*side,y,0,y+4,sun);
    }
    rect(-15,0,30,7,bark);rect(-14,4,28,4,wood);rect(-14,7,28,1,gold);
  } else if(kind==='mushrooms') {
    for(const x of [-9,6,14]){
      const h=x===6 ? 14 : 8;
      rect(x-2,0,5,h,dark);rect(x,0,2,h,'#ffdb98');
      for(let j=0;j<h*.66;j++){
        const w=Math.round(h*.86*Math.sqrt(1-(j/(h*.66))**2));
        rect(x-w,j+h-2,w*2,1,j===0 ? dark : j<4 ? '#b62130' : '#f64a25');
      }
      rect(x+2,h+2,3,2,sun);rect(x-4,h+1,2,2,sun);
    }
  } else if(kind==='basket') {
    for(const side of [-1,1]) {
      line(0,39,side*10,22,dark,2);
      line(0,39,side*10,22,wood);
    }
    for(let i=0;i<8;i++){
      rect(-4-i,14+i,9+2*i,1,dark);
      if(i>0) rect(-2-i,14+i,5+2*i,1,i%3 ? bark : wood);
    }
    rect(-11,21,23,1,gold);
    for(let x=-7;x<=7;x+=3) rect(x,18,1,2,gold);
    rect(-1,11,3,3,wood);
  } else if(kind==='vine' || kind==='chain') {
    const vine=theme==='forest' ? [bark,wood,'#cc4420'] : green;
    for(let y=0;y<144;y+=6){
      const x=kind==='vine' ? Math.round(4*Math.sin(y*.08)) : 0;
      rect(x-2,y,5,8,dark);rect(x-1,y+1,3,5,kind==='vine' ? vine[1] : bark);
      rect(x,y+2,1,4,dark);
      if(kind==='vine'){
        const s=y%12 ? 1 : -1;
        line(x,y+4,x+7*s,y,vine[0],4);line(x,y+6,x+6*s,y+3,vine[2],2);
      } else rect(x+2,y+3,1,3,wood);
    }
  } else if(kind==='post'){
    timberPost(rect,0,0,20,13);
    lashing(rect,-8,6,16);
  } else {
    const h=kind==='torch' ? 23 : 55;
    // A hewn timber with iron straps, lit from the hanging side.
    rect(-4,0,8,h,dark);
    rect(-3,0,6,h-1,bark);rect(-1,0,4,h-1,wood);
    rect(2,7,1,h-8,'#ce763a');
    for(let i=8;i<h-6;i+=13){
      rect(-1,i,1,6,bark);rect(0,i+5,1,4,bark);
      rect(1,i-2,1,4,'#e68c44');
    }
    for(const y of [5,h-10,h-4]) {
      rect(-5,y,10,4,dark);rect(-4,y+1,8,2,'#51405a');
      rect(-3,y+2,6,1,'#886061');rect(2,y+2,2,1,'#e6a367');
      rect(-2,y+1,1,1,dark);
    }
    if(kind==='lantern'){
      line(2,h-21,16,h-7,dark,4);
      line(3,h-20,16,h-7,bark,3);line(4,h-18,15,h-7,wood);
      rect(-6,h-6,33,6,dark);rect(-5,h-5,31,4,bark);
      rect(-4,h-3,29,2,wood);rect(7,h-2,11,1,'#eea659');
      for(const x of [-3,1,19,22]){
        rect(x,h-7,2,8,dark);rect(x,h-5,1,5,'#b27648');rect(x,h-2,1,2,'#ffd174');
      }
      const lantern=pixels([
        '........kkk........','........kgk........','........kkk........',
        '.......kBcBk.......','......kcyggck......','....kkBBgcBBbkk....',
        '...kBccgyggccBbk...','..kcgyypwwpyygcBk..','.kkbbbccggccbbbkkk.',
        '..kBkOOgggggOOkBk..','...kcOOywwwyOOck...','...kbOgywwwygObk...',
        '...kbOywwwwwyObk...','...kBgywwwwwygBk...','...kBggywWwyggBk...',
        '...kBcOOyyyOOcBk...','..kkbBcccccccBbkk..','..kBcgpyyyyyggcBk..',
        '...kkbBccgccBbkk...','.....kkbbcbbkk.....','.......kkgkk.......',
        '........kck........','.........k.........'
      ]);
      ctx.drawImage(lantern,64+12,144-(h-6));
    }
    if(kind==='torch') for(let i=0;i<6;i++) {
      rect(-4-i,18+i,9+2*i,1,i%3 ? bark : gold);
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=map.magFilter=T.NearestFilter;
  map.generateMipmaps=false;
  return new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide});
}

function waterWheel(root:T.Group,texture:T.Texture,{wheel,drain}:Chute,jungle:boolean) {
  const {x,y,direction}=wheel;
  const ink='#211425',gold='#ffd46b',rim=jungle ? '#51bf8b' : '#dc7837';
  const shadow=jungle ? '#0d5046' : '#733226';
  const {rect,mesh}=panel(root,x,y+.55,-.24,2.25,2.25,20);
  // Eight paddle blades, an open spoked hub and a riveted double rim.
  for(let u=0;u<45;u++) for(let v=0;v<45;v++) {
    const r=Math.hypot(u-22,v-22);
    const a=Math.atan2(v-22,u-22)*4;
    const spoke=Math.abs(Math.sin(a)),rivet=Math.abs(Math.cos(a));
    if(r>22 || r>18 && spoke>.56 || r<12 && r>6 && spoke*r>8) continue;
    const color=r<4 ? gold : r<6 || r>21 || r>17 && (r<18 || spoke>.43) ? ink :
      r>=12 && r<17 ? (r<13 || r>16 ? ink : rivet<.27 ? gold : rim) :
      r>18 || spoke*r>4 ? shadow : rim;
    rect(u,v,1,1,color);
  }
  const hub=panel(root,x,y+1.225,-.16,.9,.9,20);
  for(let i=7;i>=0;i--) hub.rect(8-i,8-i,2+i*2,2+i*2,i<4?'#fffbd0':i<6?'#5affef':ink);
  hub.mesh.rotation.z=Math.PI/4;
  const aura=glow(texture,0x33ffea,3.8,3.8,x,y+1.675,-.12,.85);
  root.add(aura);
  // Mark the last safe jump on both launches, not the turn onto the lower shelf.
  if(direction>0) {
    const launch=drain.x-(jungle ? 1 : .5);
    const cue=panel(root,launch,y-(launch-x)+1.55,-.18,1.4,1.4,20);
    for(const [w,color] of [[5,ink],[3,gold],[1,'#fffada']] as const) {
      for(let j=6;j<=21;j++) cue.rect(j-w,j-w,2*w,2*w,color);
      cue.rect(9,21-w,12+w,w*2,color);
      cue.rect(21-w,9,w*2,12+w,color);
    }
  }
  return (time:number,lit:boolean)=>{
    hub.mesh.visible=aura.visible=lit;
    mesh.rotation.z=lit ? -direction*Math.floor(time*18)*Math.PI/24 : 0;
  };
}

export function trailScenery(root:T.Group,theme:Environment,texture:T.Texture,brazier:Brazier,chapter:StoryChapter) {
  const flames:ReturnType<typeof brazier>[]=[];
  const materials=new Map<Prop,T.MeshBasicMaterial>();
  const anchors:{group:T.Object3D;cell:number}[]=[];
  const jungle=chapter.level.jungle;
  const lines=chapter.level.ziplines ?? [];
  const updateOaks=chapter.forest && woodlandArt(root,chapter.forest,anchors,lines);
  const wheels=chapter.level.layout.chutes?.map(c=>waterWheel(root,texture,c,!!jungle));
  const signals=lines.map((line,i)=>cableArt(root,texture,line,lines[i-1]?.transfer));
  const markers=trailMarkers(root,texture,chapter.level,anchors,chapter.forest?.arrows ?? jungle?.arrows ?? chapter.level.upper?.arrows ?? []);
  const shape=new T.PlaneGeometry(128/22,144/22).translate(0,72/22,0);
  let palmShape:T.PlaneGeometry|undefined;
  const breeze={value:new T.Vector2()};
  const lights:T.Sprite[]=[];
  function prop(kind:Prop,x:number,y:number,scale=1,parent=root) {
    if(!materials.has(kind)) materials.set(kind,trailProp(kind,theme));
    const group=new T.Group();
    const geometry=kind==='palm'
      ? (palmShape??=new T.PlaneGeometry(128/22,144/22,10,12).translate(0,72/22,0))
      : shape;
    group.add(new T.Mesh(geometry,materials.get(kind)));
    const z=-.45-noise(x,y)*.3;
    group.position.set(x,y+z/7-.1,z);
    group.scale.set(scale,Math.abs(scale),1);
    parent.add(group);
    if(parent===root) anchors.push({group,cell:Math.floor(x)+(y-1)*WIDTH});
    if(kind==='lantern') {
      const light=glow(texture,0xff9632,3,3,21/22,34/22,.15,.74);
      group.add(light);lights.push(light);
    }
    if(kind==='torch' || kind==='basket') {
      const flame=brazier(texture,0,x+parent.position.x);
      flame.fire.position.z=.2;
      flame.light.position.z=.19;
      if(kind==='torch')flame.fire.position.y=1;
      group.add(flame.fire,flame.light);
      flames.push(flame);
    }
    return group;
  }
  function plant(kind:Prop,points:number[][]) {
    for(const [x,y,size] of points) prop(kind,x,y,size);
  }
  const palms=theme==='island' ? palmFronds(root) : undefined;
  if(theme==='island'){
    if(chapter.level.driftwood) {
      if(chapter.level.patrols?.some(p=>p.boss==='captain')) galleon(root);
      for(let x=10;x<91;x+=4) if(chapter.level.layout.solid[x+25*WIDTH]===Material.Sand)
        prop('palm',x+.5,26,noise(x,4)>.5?1:-.82);
    } else plant('palm',[[9,28,-1.2],[11,27,1.14],[13,26,-.77],[33,26,.84],[47,26,-1],[49,26,.7],[56,26,1.15],
      [64,26,-.78],[70,26,1.18],[72,26,-.9]]);
    if(!chapter.level.driftwood) plant('fern',[[10.5,27],[13.7,26,.7],[32.6,26,.75],[48.5,26],[56,26]]);
  }
  if(chapter.forest) {
    const bear=chapter.level.patrols?.find(p=>p.boss==='bear');
    if(bear)bearDen(root,bear);
    plant('lantern',chapter.forest.lights);
    for(let x=8;x<91;x+=3) {
      const y=chapter.forest.surface[x];
      if(y===chapter.forest.surface[x+1] && chapter.level.layout.solid[x+(y-1)*WIDTH]===Material.Grass &&
        !chapter.level.layout.solid[x+y*WIDTH]) prop(noise(x,3)>.47 ? 'fern' : 'mushrooms',x+.5,y,.55+noise(x,4)*.52);
    }
  } else if(jungle) {
    plant('fern',jungle.props.fern);
    plant('reeds',jungle.props.reeds);
    plant('obelisk',jungle.props.obelisk);
    if(jungle.slug==='temple') plant('torch',[[61.7,30],[69.5,30],[73.8,40]]);
  }
  const dunes=chapter.level.desert;
  const animateDesert=dunes && desertArt(root,dunes,chapter.level.ladders,anchors);
  const landmark=jungle && jungleLandmarks(root,jungle.id);
  const island=chapter.level.island;
  if(island && ![200,208,215,217,218].includes(island.id))
    islandPiers(root,chapter.level.layout.solid,anchors);
  const animateIsland=chapter.level.island && islandArt(root,chapter.level.island);
  const animateRiver=chapter.level.river && riverArt(root,chapter.level.river);
  const animateGrove=chapter.level.grove && canopyArt(root,chapter.level.grove);
  if(chapter.level.course) takeoffMarkers(root,chapter.level.course);
  if(dunes && !chapter.level.patrols?.some(p=>p.boss==='pharaoh')) {
    for(const pool of dunes.springs) {
      plant('palm',[[pool.left-1,26,.88],[pool.right+.9,26,-.77]]);
      plant('reeds',[[pool.left-.45,26,.7],[pool.right+.4,26,.72]]);
    }
    for(const ruin of dunes.ruins) {
      if(ruin.enclosed) {
        prop('torch',ruin.left+2,ruin.y);
        prop('torch',ruin.right-2,ruin.y);
      }
    }
    for(const slick of dunes.oil) prop('torch',slick.left-.5,slick.y);
    for(const pit of dunes.sand) prop('obelisk',pit.left-.5,pit.y,.48);
  } else if(theme==='desert' && chapter.portal && chapter.portal.x>80) {
    const tomb=chapter.level.patrols?.some(p=>p.boss==='pharaoh');
    for(const x of tomb?[9,35]:[9,35,59,83,90]) prop('obelisk',x,26,1.3);
    if(chapter.level.key) prop('torch',chapter.level.key.x-8,26);
    if(tomb) {
      // Recessed sandstone courses, turquoise frieze and winged sun disks.
      const {rect:r}=panel(root,68.5,25,-1.3,59,12,16);
      r(0,0,944,192,'#1c1022');
      for(let j=0;j<16;j++) for(let i=-1;i<40;i++) {
        const u=i*24+j%2*12,v=j*12;
        r(u,v,23,11,noise(i,j)>.6?'#442032':'#361a2b');
        r(u,v+10,23,1,'#54283a');
      }
      for(const y of [16,140]) {
        r(0,y,944,16,'#160d23');r(0,y+1,944,2,'#ae5330');r(0,y+13,944,2,'#ae5330');
        for(let x=0;x<944;x+=12) {
          r(x,y+4,10,8,'#154653');r(x+1,y+5,6,6,'#286366');
          r(x+1,y+5,4,4,'#102038');
        }
      }
      for(const x of [43,52,61,70,79,88]) {
        const u=(x-39)*16;
        r(u-10,15,20,160,'#160f20');r(u-8,20,16,150,'#662c31');
        for(const y of [25,35,128,134]) r(u-12,y,24,4,'#b56031');
        for(const dir of [-1,1]) for(let i=0;i<32;i++) {
          const s=u+72+dir*i,h=102+Math.floor(i*i/90);
          r(s,h,1,7+i%4,'#195c68');r(s,h+8,1,2,'#e49841');
        }
        for(let i=-10;i<=10;i++) {
          const h=Math.round(Math.sqrt(100-i*i));
          r(u+72+i,108-h,1,2*h+1,'#e89336');
          if(h>4) r(u+72+i,111-h,1,2*h-6,'#a53529');
        }
        prop('torch',x+1,26);
      }
    }
  } else if(theme==='desert' && chapter.level.crateGate){
    plant('torch',[[9,24],[30,24],[34,24]]);
    plant('obelisk',[[20.5,25,.75]]);
  } else if(theme==='desert'){
    plant('obelisk',[[10.3,27,1.3],[30,27],[41,26,1.1],[49,26,.8],[56,26,1.25]]);
    plant('cactus',[[11.5,27,.6],[13,26],[19.5,26,.48],[26,25,-.75],[35,25],[48,26,.56]]);
  }
  const furnace=chapter.level.flood?.kind==='lava' && furnaceArt(root,texture,chapter.level.flood);
  if(furnace)plant('torch',[[13,18],[38,26],[31,31],[9,39],[17,44],[31,49],[51,49]]);
  else if(theme==='castle') plant('torch',chapter.level.upper?.lights ?? [[9,27],[18,27],[26,27],[35,27],[42,27],[47,27],[56,27],[68,27],[76,27],[86,27]]);
  // Pier posts stay on the original ends. Don't plant new ones on a cut plank.
  for(const [a,b,top] of chapter.forest || chapter.level.driftwood ? [] : trails[theme].bridges ?? []) {
    for(const x of [a+.5,b-.5]){
      const group=prop('post',x,top);
      if(theme==='island') {
        const pile=submergedPile();
        pile.position.set(x,LAGOON_Y-3,pile.position.z);
        root.add(pile);
        anchors.push({group:pile,cell:Math.floor(x)+(top-1)*WIDTH});
        continue;
      }
      const pile=new T.Mesh(new T.PlaneGeometry(.24,6),new T.MeshBasicMaterial({color:0x492231}));
      pile.position.set(0,-2.9,-.08);
      group.add(pile);
    }
  }
  const palmMaterial=materials.get('palm');
  if(palmMaterial) {
    // Bend from the roots, then let the leaf tips lag behind the crown.
    // Mirrored trees should still lean in the same gust.
    palmMaterial.onBeforeCompile=shader=>{
      shader.uniforms.breezeTime=breeze;
      shader.vertexShader='uniform vec2 breezeTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=breezeTime.x*1.35-modelMatrix[3].x*.24;
        float wind=breezeTime.y*.044+.105*sin(phase)+.04*sin(phase*1.74+.8);
        float heightRatio=clamp(position.y*22./85.,0.,1.);
        float tip=(position.x-16./22.)*sign(modelMatrix[0].x);
        float crown=smoothstep(1.65,3.55,position.y);
        transformed.x+=sign(modelMatrix[0].x)*wind*heightRatio*heightRatio;
        transformed.y-=tip*crown*(wind*.29+.021*sin(phase*2.15-tip));
      `);
    };
  }
  const hangers=new T.Group();
  root.add(hangers);
  if(theme==='swamp' || theme==='forest' || theme==='castle') {
    const iron=theme==='castle';
    for(let i=0;i<18;i++) {
      const x=-24+i*4.4+noise(i,5)*2;
      if(iron && i%2) continue;
      const link=prop(iron ? 'chain' : 'vine',x,-.4-noise(i,7)*(iron ? 1.65 : 2.8),i%2 ? -.96 : .96,hangers);
      if(iron) {
        const bowl=prop('basket',0,0,1.1,link);
        bowl.position.set(0,-1.92,.12);
      }
    }
  }
  const colors={
    swamp:[0xfffc6a,0xffcb25],forest:[0xffcf48,0xe85216],desert:[0xffe6a3,0xffb358],
    island:[0xfffaff,0xb7ffff],castle:[0xffc530,0xff582a]
  }[theme];
  // The island shader places its glints directly on the projected surface.
  const flecks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial(),theme==='island' || chapter.rain ? 0 : 56);
  flecks.frustumCulled=false;
  root.add(flecks);
  const matrix=new T.Matrix4();
  for(let i=0;i<flecks.count;i++) flecks.setColorAt(i,new T.Color(colors[i%2]));
  const leaf=theme==='forest',sand=theme==='desert';
  return {
    terrainChanged(solid:Uint8Array){
      updateOaks?.(solid);
      for(const signal of signals)signal.terrainChanged(solid,chapter.level.layout.width ?? WIDTH);
      for(const {group,cell} of anchors) group.visible=!!solid[cell];
    },
    update(time:number,cx:number,cy:number,hw:number,hh:number,hasKey:boolean,litSignals:ReadonlySet<Zipline>=new Set(),liveLines=lines,simulationTime=time,weather?:Weather,wheelsLit=0) {
      wheels?.forEach((animate,i)=>animate(simulationTime,i<wheelsLit));
      animateDesert?.(simulationTime,cx,hw);
      animateGrove?.(simulationTime);
      animateRiver?.(simulationTime);
      animateIsland?.();
      if(furnace)furnace(simulationTime,hasKey);
      landmark?.(simulationTime);
      signals.forEach((signal,i)=>signal.update(litSignals.has(liveLines[i]),liveLines[i]));
      markers?.update(time,hasKey);
      breeze.value.set(time,weather?.wind ?? 0);
      palms?.(cx,cy,hw,hh,time);
      hangers.position.set(cx-snap((cx-17.5)*.62),cy+hh-5/7-snap(Math.tanh((cy-28)*.2)),-5);
      for(const flame of flames) flame.update(time);
      lights.forEach((light,i)=>light.material.opacity=.7+.11*Math.sin(time*5+i));
      const tick=Math.floor(time*15)/15,span=2*hw+2;
      for(let i=0;i<flecks.count;i++){
        const phase=noise(i,72),t=tick*(.48+phase)+i*4.7;
        const calm=sand ? 5*t : leaf ? t : Math.sin(t)*.5;
        const drift=calm+(weather?.drift ?? 0)*(.42+phase*.28);
        const lift=theme==='castle' ? t : leaf ? -t : Math.sin(t*1.6)*.23;
        const x=(100+noise(i,84)*span+drift-cx*.73)%span;
        const y=sand ? 25+noise(i,48)*3+lift :
          (leaf ? cy-7.5 : 21)+((noise(i,48)*15+lift)%15+15)%15;
        const size=Math.sin(t*3)>.15 ? (leaf ? 2 : 1) : 0;
        matrix.makeScale((sand ? 4 : leaf ? 1.6 : 1)*size/22,size/22,1);
        matrix.setPosition(cx+snap(x-span/2),snap(y),-.23);
        flecks.setMatrixAt(i,matrix);
      }
      flecks.instanceMatrix.needsUpdate=true;
    }
  };
}
