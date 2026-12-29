import * as T from 'three';
import { ART_PIXELS, snapActor } from './render-scale.ts';
import { pixelMap } from './pixel-sheet.ts';
import {boughs} from './high-boughs.ts';
import { lair } from './forest-canopy.ts';
import { glow, noise, LIQUID_FRONT } from './art.ts';
import { HEIGHT, WIDTH, Material } from './generator.ts';
import type { AuthoredLevel } from './game.ts';
import { cableDeflection,cableY,postFoot, type ForestPlan, type Zipline } from './woodlands.ts';

type Anchors={group:T.Object3D;cell:number}[];

export function panel(root:T.Group,x:number,y:number,z:number,w:number,h:number,scale:number) {
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d')!;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;
  map.magFilter=map.minFilter=T.NearestFilter;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.5}));
  mesh.position.set(x,y+h/2+z/7,z);
  root.add(mesh);
  const rect=(u:number,v:number,a:number,b:number,color:string)=>{
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(u),canvas.height-Math.round(v)-b,a,b);
  };
  return {rect,mesh};
}

// Share the story forest's tree painter without allocating a world-sized texture.
function forestPainter(rect:ReturnType<typeof panel>['rect'],surface:Uint8Array,s:number,tropical=false){
  function crown(cx:number,cy:number,limbs=true) {
    if(limbs)for(const dir of [-1,1]) for(let i=0;i<72;i++){
      const h=cy-60+i*.68+5*Math.sin(i/13),w=Math.ceil(24-i*.29);
      rect(cx+i*dir,h,1,w,'#311527');
      rect(cx+i*dir,h+w-3,1,4,'#65302b');
      if(i>22 && noise(i,dir)<.12) rect(cx+i*dir,h-13,1,16,'#3c512a');
    }
    const leaves=tropical ? ['#08252c','#0c4138','#12623e','#339445','#7fbc34','#d2ec55'] :
      ['#41132c','#6e1932','#ac2630','#dc4823','#ff8823','#ffd34c'];
    for(let i=0;i<88;i++){
      const dx=noise(i+cx,34)*164-82;
      const y=cy-19+noise(i,5)*44-Math.abs(dx)*.3;
      const radius=9+noise(i,13)*18;
      for(let j=-radius;j<radius;j+=2){
        const half=Math.floor(Math.sqrt(radius*radius-j*j)*.68);
        const top=y+half+noise(i,j)*5;
        const depth=half*2+4+Math.floor(noise(i,j)*5);
        for(let k=0;k<depth;k+=2) {
          const tone=Math.floor(4*(1-k/depth)+noise(j,k+i)*1.95);
          rect(cx+dx+j,top-k,3,3,leaves[tone]);
          if(k<4 && noise(j,i)>.74)rect(cx+dx+j+1,top-k+2,2,1,leaves[5]);
          if(k>depth-4 && noise(j,i)>.65){
            const x=cx+dx+j,v=top-k;
            rect(x,v-2,2,2,leaves[tone+1]);
            rect(x+1,v-3,2,1,leaves[tone+2]);
            if(noise(i,j)>.7)rect(x+3,v-5,1,2,leaves[tone+2]);
          }
        }
      }
    }
  }
  function supportTree(cx:number,cy:number) {
    const base=surface[Math.floor(cx/s)]*s;
    const bark=tropical
      ? ['#121627','#24192d','#3d2133','#522a35','#6d3941','#985442','#b4734a']
      : ['#231126','#39142a','#542035','#762931','#923829','#b4572c','#dd8040'];
    const bend=(v:number)=>3*Math.sin(v*.047+cx);
    const radiusAt=(v:number)=>Math.round(12+noise(cx,3)*5+(cy-v)*.025+Math.max(0,base+20-v)*.7);
    // Flaring roots taper into the soil, even across a shaft entrance.
    for(let i=0;i<7;i++){
      const side=i-3,len=11+noise(i,cx)*15;
      for(let j=0;j<len;j++){
        const w=Math.ceil(6*(1-j/len)),u=cx+bend(base)+side*(7+j*.17)+2*Math.sin(i+j/5);
        rect(u-w,base-j,2*w,1,bark[0]);
        rect(u-w+1,base-j,Math.max(1,w),1,bark[i<3 ? 3 : 2]);
      }
    }
    for(let v=base;v<cy;v++) {
      const radius=radiusAt(v);
      for(let u=-radius;u<=radius;u++) {
        const ridge=u+2*Math.sin(v*.094+u*.14)+Math.sin(v*.023+cx);
        const groove=Math.floor(ridge/4);
        const light=2.3-u/radius*1.35+noise(groove,cx)*1.7;
        const fleck=noise(u,Math.floor(v/6));
        let tone=Math.floor(light+fleck*.8);
        if(ridge-4*groove<1 && noise(groove,Math.floor(v/16))>.27)tone-=2;
        if(fleck<.06)tone--;
        if(v>cy-64)tone-=Math.floor((v-cy+64)/18);
        if(Math.abs(u)>radius-2)tone=u<0 ? 1 : 0;
        rect(cx+bend(v)+u,v,1,1,bark[Math.max(0,Math.min(6,tone))]);
      }
    }
    // Old branch scars surrounded by concentric grain and shelf fungi.
    for(let v=base+24;v<cy-62;v+=49+Math.floor(noise(cx,v)*38)){
      const side=noise(v,cx)>.5 ? 1 : -1;
      const x=cx+bend(v)+side*radiusAt(v)*.52;
      for(let j=-10;j<=14;j++){
        const r=Math.round(5*Math.max(0,1-Math.abs(j)/(j<0 ? 11 : 15)));
        const u=x+Math.sin(j*.19);
        rect(u-r,v+j,2*r+1,1,bark[side>0 ? 1 : 2]);
        rect(u-r-1,v+j,1,1,bark[side>0 ? 3 : 5]);
        if(r>1)rect(u-r+1,v+j,2*r-2,1,bark[side>0 ? 2 : 4]);
        if(r>2)rect(u-1,v+j,3,1,bark[1]);
      }
      const moss=tropical ? ['#163633','#347543','#90ad43'] : ['#441525','#a34228','#ee9843'];
      for(let i=0;i<3;i++){
        const y=v-9+i*4,w=3+Math.floor(noise(i,v)*5);
        const u=cx+bend(y)+side*(radiusAt(y)-3)+(side<0 ? -w : 0);
        rect(u+1,y,w-1,2,moss[0]);rect(u,y+1,w+1,2,moss[0]);
        rect(u+1,y+2,w-1,2,moss[1]);rect(u+2,y+3,w-3,1,moss[2]);
      }
    }
    crown(cx,cy);
  }
  function brace(cx:number,y:number,radius:number,dirs=[-1,1]){
    for(const dir of dirs) for(let i=0;i<radius;i++) {
      const v=y-13-(radius-i)*.76;
      rect(cx+i*dir,v,2,9,'#211023');rect(cx+i*dir,v+2,2,5,'#803324');
      rect(cx+i*dir,v+6,2,1,'#da702c');
    }
  }
  return {crown,supportTree,brace};
}

// The roots run behind the diggable soil and taper into the spring.
// Keep their tips above the through lane so they don't read as hazards.
function springRoots(root:T.Group){
  const s=16;
  const {rect}=panel(root,470,82,LIQUID_FRONT+.02,24,14,s);
  for(const [x,tip,dx] of [[462,86,2],[464,85,-2],[465,86,1],[468,87,2],[470,86,-1],
    [472,87,2],[473,85,-1],[476,85,1],[477,86,2]]){
    const len=(95-tip)*s;
    for(let i=0;i<len;i++){
      const t=i/len;
      const u=(x-458+dx*t*t)*s+Math.sin(i*.08+x)*3;
      const v=13*s-i,w=Math.ceil(1+8*(1-t));
      rect(u-w,v,w*2,1,'#0e2024');
      rect(u-w+1,v,w,1,'#563129');
      if(w>3)rect(u-w+2,v,1,1,'#996341');
      if(i%27===0 && w>2){
        const d=i%2 ? 1 : -1;
        for(let j=0;j<w*4;j++)rect(u+d*j*.48,v-j,2,1,'#163433');
      }
    }
  }
}

// Reuse the canopy silhouettes with cooler foliage and low, spreading limbs.
// The two surface ropes attach to this tree, independent of excavated tiles.
export function mangroveTrees(root:T.Group,surface:Uint8Array){
  springRoots(root);
  const s=12;
  for(const [x,base,top] of [[402,90,115],[475,90,130]]){
    const {rect}=panel(root,x,base,-1.15,32,top-base+9,s);
    const paint=(u:number,v:number,w:number,h:number,tint:string)=>rect(u-(x-16)*s,v-base*s,w,h,tint);
    const {supportTree,crown,brace}=forestPainter(paint,surface,s,true);
    supportTree(x*s,top*s);
    if(x===402){
      // The lower step cantilevers from the shrine. The two higher
      // decks rest on opposing limbs with clearance for the swing.
      brace(415*s,102.2*s,3*s,[-1]);
      brace(415*s,104.2*s,6*s,[-1]);
      brace(x*s,106.2*s,5*s,[1]);
      brace(415*s,109.2*s,7*s,[-1]);
      for(const [end,y] of [[395.5,110],[408.5,111]]){
        const d=Math.sign(end-x);
        for(let i=0;i<94;i++){
          const v=y*s+5-48*(1-i/80)**2;
          const u=x*s+d*i;
          const h=21-Math.floor(i/7);
          paint(u,v,1,h,'#101722');
          paint(u,v+2,1,h-3,i%9<3 ? '#432130' : '#582639');
          paint(u,v+h-3,1,2,'#95482c');
          paint(u,v+h,1,3+Math.floor(noise(i,y)*4),'#498438');
        }
        crown(end*s,(y+4)*s,false);
      }
    }else{
      // The rope is tied to a living limb behind the cuttable walkway.
      paint(471*s,113*s-4,4*s,10,'#2c1625');
      paint(471*s+1,113*s-2,4*s,4,'#65302b');
      for(const [height,end] of [[106,479],[107,467],[114,469],[114,479],[123,473.5],[123,477.5]]){
        brace(x*s,(height+.2)*s,Math.abs(end-x)*s,[Math.sign(end-x)]);
      }
      crown(468*s,129*s,false);
      crown(483*s,130*s,false);
    }
  }
}

// The rear face carries the bluff behind the walkable recess, including
// after the player mines the eastern seam. Keep the rock darker than the
// foreground and light only the broken edges facing the forest.
function lairRecess(root:T.Group) {
  const s=ART_PIXELS;
  const {rect}=panel(root,226,95,-1,22,17,s);
  const shades=['#170f1c','#1f1425','#28192b','#322032','#422837','#5c3440','#834335','#ac5938'];
  // Offset the veins in each tilted stratum to avoid a regular brick pattern.
  for(let y=0;y<17*s;y++){
    const edge=Math.round(s*(1.9+.9*Math.sin(y*.022)+.25*Math.cos(y*.071))+3*Math.sin(y*.29));
    let start=edge,ink=0;
    for(let x=edge;x<21*s;x++){
      const chip=noise(x>>2,y>>2);
      const u=x+y*.66+7*Math.sin(y*.079)+chip*3;
      const v=y-x*.51+6*Math.cos(x*.054)+2*Math.sin(u*.13)+chip*2;
      const row=Math.floor(v/26),seam=v-row*26;
      const span=44+noise(row,4)*62;
      const along=u+noise(row,7)*74+seam*(.4+Math.sin(u*.04));
      const column=Math.floor(along/span),split=along-column*span;
      const light=noise(column,row)*1.6+Math.max(0,3-(x-edge)/36);
      const cut=seam<2 || split<2 ? -2 : seam>24 || split<6 ? 1 : 0;
      const tone=Math.floor(light+cut+chip*.8+seam*.025);
      const next=x-edge<2 ? 6 : Math.max(0,tone);
      if(next!==ink){
        if(x>start)rect(start,y,x-start,1,shades[ink]);
        start=x;ink=next;
      }
    }
    rect(start,y,21*s-start,1,shades[ink]);
  }
}

// The mouth is scenery behind the patrol. Bury its lower edge in the
// existing ground so the lip stays sealed across the terrain bevel.
export function bearDen(root:T.Group,foot:{x:number;y:number}){
  const url=new URL('./assets/emberdeep/bristleback-den.png',import.meta.url);
  const map=pixelMap(new T.TextureLoader().load(url.href));
  const width=352/ART_PIXELS,height=176/ART_PIXELS;
  const den=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,alphaTest:.5}));
  den.position.set(foot.x,foot.y+height/2-5/ART_PIXELS,-.86);
  snapActor(den);
  root.add(den);
}

export function canopyTrees(root:T.Group,surface:Uint8Array,anchors:Anchors){
  const s=12,left=138,bottom=88,width=96;
  const {rect}=panel(root,left+width/2,bottom,-1.2,width,72,s);
  // Sink each root flare to the downhill edge of its trunk.
  const bases=surface.map((_,x)=>Math.min(...surface.subarray(Math.max(0,x-3),x+4)));
  const {supportTree,brace,crown}=forestPainter((x,y,w,h,tint)=>rect(x-left*s,y-bottom*s,w,h,tint),bases,s);
  for(const [x,y] of [[150,151],[163,154],[172,141],[180,152],[192,154],[202,151],[214,148],[224,136],[231,132]]){
    supportTree(x*s,y*s);
  }
  for(const [a,b,y] of boughs)timberWalk(root,{left:a,right:b,y:y-96,bridge:false},anchors,surface.length);
  for(const x of [150,163,180,192,202])crown(x*s,(x===163||x===192?154:152)*s);
  for(const [a,b,y] of boughs)brace((a+b)*.5*s,(y-96+.32)*s,(b-a)*.44*s);
  lairRecess(root);
  bearDen(root,lair);
  // Paint each cuttable section independently so holes follow the pickaxe.
  const bark=['#311326','#55202a','#813125','#aa4924','#d87632','#f5a747'];
  for(let y=126;y<131;y++)for(let x=153;x<155;x++){
    const {mesh,rect:paint}=panel(root,x+.5,y,.69,1,1,s);
    anchors.push({group:mesh,cell:x+y*surface.length});
    for(let i=0;i<s;i++)for(let j=0;j<s;j++){
      const u=(x-153)*s+i,v=y*s+j;
      const ridge=Math.floor((u+1.6*Math.sin(v*.19+u*.16))/3);
      const shade=Math.floor(2.4*(1-u/24)+noise(ridge,22)*2+noise(u,Math.floor(v/6)));
      paint(i,j,1,1,bark[u===0 || u===23 ? 0 : shade]);
    }
  }
  for(const [x,y,r] of [[150,117,3],[150,126,2.7],[163,110,4],[163,127,3],[172,111,3],
      [171,117,1.8],[180,118,2],[192,119,2.4],[202,118,3.8]]){
    brace(x*s,(y+.32)*s,r*s);
  }
}

export function woodlandArt(root:T.Group,plan:ForestPlan,anchors:Anchors,lines:readonly Zipline[]) {
  // A single rear plane keeps earth behind excavated tiles. Root strands,
  // timbers and foliage are painted once, independent of terrain rebuilds.
  const s=12;
  const {rect}=panel(root,WIDTH/2,0,-1.2,WIDTH,HEIGHT+7,s);
  const earth=['#190f20','#211124','#281626','#311a29','#3c202b'];
  for(let x=0;x<WIDTH*s;x+=3) {
    const top=plan.surface[Math.floor(x/s)]*s;
    for(let y=0;y<top;y+=3) {
      const field=noise(Math.floor((x+y*.6)/16),Math.floor(y/7))*.55+noise(x,y)*.45;
      rect(x,y,3,3,earth[Math.floor(field*5)]);
    }
    if(noise(x,9)<.19) {
      let u=x;
      for(let j=0;j<20+noise(x,11)*85;j++) {
        const w=Math.max(1,Math.floor(6-j*.09));
        u+=Math.sin(j*.19+x)*.6;
        if(u<0 || u+w>=WIDTH*s || plan.surface[Math.floor(u/s)]*s<top-j || plan.surface[Math.floor((u+w)/s)]*s<top-j) break;
        rect(u,top-j-1,w,1,'#170f1e');
        if(w>1) rect(u,top-j-1,1,1,'#4c2628');
      }
    }
  }
  const {crown,supportTree,brace}=forestPainter(rect,plan.surface,s);
  // Two pulleys attach to the same bare trunk at a transfer. There is
  // deliberately no horizontal brace that could be mistaken for a deck.
  lines.forEach((line,i)=>{
    if(line.transfer) supportTree((line.right+lines[i+1].left)*s/2,(line.end+6)*s);
  });
  for(const deck of plan.decks) {
    const {left,right,y,bridge}=deck;
    timberWalk(root,deck,anchors);
    if(bridge) continue;
    const cx=(left+right)*s/2;
    supportTree(cx,(y+6+noise(left,7)*2)*s);
    brace(cx,y*s,(right-left)*s*.43);
  }
  for(const tree of plan.trees) {
    const cy=tree.top*s;
    for(let i=0;i<tree.width*s;i++){
      rect(tree.x*s+i,tree.y*s,1,cy-tree.y*s,earth[Math.floor(noise(i,7)*3)]);
    }
    crown((tree.x+tree.width/2)*s,cy);
  }
  // Watchtower posts, cross-braces and red pennants behind the last climb.
  if(plan.slug==='camp') {
    for(let x=66*s;x<91*s;x+=60) {
      rect(x,39*s,6,122,'#271323');rect(x+1,39*s,2,122,'#69302b');
      for(let i=0;i<60;i++) rect(x+i,46*s+i*.55,2,4,'#41202a');
      rect(x-1,49*s,62,4,'#301726');
      for(let i=0;i<16;i++){
        const h=18+Math.abs(i-8);
        rect(x+6+i,49*s-h,1,h,i%5 ? '#911e30' : '#c83429');
        rect(x+6+i,49*s-h+2,1,1,'#ff9941');
      }
    }
  }
}

export function timberWalk(root:T.Group,{left,right,y,bridge}:ForestPlan['decks'][number],anchors:Anchors,stride=WIDTH) {
  const ink='#241020';
  for(let x=left;x<right;x++) {
    const {rect:r,mesh}=panel(root,x+.5,y-1,.69,1,1,22);
    anchors.push({group:mesh,cell:x+(y-1)*stride});
    const n=bridge ? 2 : 1,w=22/n;
    r(0,1,22,21,ink);
    for(let i=0;i<2;i++) {
      r(0,3+i*6,22,5,'#60232a');r(0,6+i*6,22,2,'#9b4124');
      r(noise(x,i)*10,5+i*6,10,1,'#411727');
    }
    for(let u=0;u<22;u+=w) {
      r(u,15,w-1,6,'#ac5025');r(u,19,w-1,2,'#ee9235');r(u+1,21,w-2,1,'#ffe899');
      r(u+2,16,2,2,ink);r(u+2,17,1,1,'#ffd880');
    }
    if((x-left)%3===0 || x===right-1) {
      r(6,0,9,15,ink);r(7,1,6,13,'#563042');r(7,2,1,12,'#b3593f');
      for(const v of [3,10]) { r(9,v,3,3,ink);r(9,v+1,2,2,'#efaa50'); }
    }
  }
  if(!bridge) return;
  const {rect:r}=panel(root,(left+right)/2,y,-.4,right-left+1,3,22);
  const span=(right-left)*22;
  for(let i=0;i<=span;i++) {
    const t=i/span,h=Math.round(47-110*t*(1-t));
    if(i%11===0) {
      r(10+i,0,3,h,ink);r(11+i,0,1,h,'#cc7136');
      r(9+i,h-4,5,6,'#532129');
    }
    r(11+i,h,1,5,ink);r(11+i,h+1,1,3,'#9d4e26');
    r(11+i,h+3-(i%4<2 ? 1 : 0),1,1,'#ffcb71');
  }
  for(const u of [6,span+6]) {
    r(u,0,11,57,ink);r(u+2,0,7,55,'#8e3c26');r(u+2,0,2,54,'#ec9036');
    for(const v of [4,39,44,52]) {
      r(u-1,v,13,5,ink);r(u,v+1,11,3,'#ad5525');r(u,v+3,10,1,'#ffdd83');
    }
  }
}

function postExtension(root:T.Group,x:number,y:number) {
  // Repeat the grain below the bottom iron band instead of stretching it.
  const {rect,mesh}=panel(root,x,0,-.19,1,3,22);
  rect(5,0,13,66,'#210e24');rect(7,0,9,66,'#8a3922');rect(7,0,2,66,'#d66820');
  for(let v=0;v<66;v+=11){
    rect(10,v,1,8,'#5f2224');rect(14,v+4,1,5,'#b85323');
  }
  rect(3,0,17,7,'#210e24');rect(5,2,13,4,'#af5522');rect(5,5,12,1,'#fff9ab');
  for(const u of [6,14]){
    rect(u,1,3,4,'#210e24');rect(u,3,2,1,'#fff9ab');
  }
  const map=mesh.material.map!;
  map.wrapT=T.RepeatWrapping;
  mesh.visible=false;
  return (solid:Uint8Array,width:number)=>{
    const top=y-3,base=postFoot(solid,width,x,y)-.75;
    mesh.visible=base<y-3.45;
    if(!mesh.visible)return;
    mesh.position.y=(top+base)/2+mesh.position.z/7;
    mesh.scale.y=map.repeat.y=(top-base)/3;
    map.offset.y=1-map.repeat.y;
  };
}

export function cableArt(root:T.Group,texture:T.Texture,line:Zipline,airStart=false) {
  const {left,right,start,end}=line,span=(right-left)*22;
  const {rect:r}=panel(root,(left+right)/2,end-3.45,-.18,right-left+2,start-end+5,22);
  const ink='#210e24',gold='#ffb020',shine='#fff9ab';
  const height=(i:number)=>Math.round((cableY(line,left+i/22)-end+3.45)*22);
  const posts:ReturnType<typeof postExtension>[]=[];
  function terrainChanged(solid:Uint8Array,width:number) {
    for(const update of posts)update(solid,width);
  }
  for(const i of [0,span]) {
    const u=i+22,h=height(i);
    if(i===0 ? airStart : line.transfer) {
      const x=i===0 ? u-22 : u;
      r(x,h-5,22,10,ink);r(x,h-3,22,6,'#924324');r(x,h+1,22,2,gold);
    } else {
      posts.push(postExtension(root,i===0 ? left : right,i===0 ? start : end));
      r(u-6,h-76,13,90,ink);r(u-4,h-76,9,88,'#8a3922');r(u-4,h-76,2,88,'#d66820');
      for(let i=0;i<5;i++){
        r(u-1,h-71+i*11,1,8,'#5f2224');r(u+3,h-67+i*11,1,5,'#b85323');
      }
      for(const v of [-69,-18,8]) {
        r(u-8,h+v,17,7,ink);r(u-6,h+v+2,13,4,'#af5522');r(u-6,h+v+5,12,1,shine);
        for(const pin of [-5,3]){
          r(u+pin,h+v+1,3,4,ink);r(u+pin,h+v+3,2,1,shine);
        }
      }
    }
    // Brass pulley, iron backing plate and a pin through the axle.
    for(let j=-10;j<=10;j++){
      const radius=Math.round(Math.sqrt(110-j*j));
      r(u-radius,h+j,2*radius+1,1,ink);
      if(radius<5)continue;
      r(u-radius+2,h+j,2*radius-3,1,j>4 ? gold : '#8f4026');
      r(u-radius+2,h+j,2,1,j>1 ? shine : '#d77428');
      if(Math.abs(j)<7)r(u-radius+4,h+j,2*radius-7,1,'#371d35');
    }
    r(u-4,h-3,9,7,ink);r(u-3,h-4,7,9,ink);
    r(u-3,h-2,7,5,'#826270');r(u-2,h-3,5,7,'#826270');
    r(u-2,h+1,4,2,'#ffecbf');r(u-1,h-1,3,2,ink);
  }
  const rope=panel(root,(left+right)/2,end-3.45,-.17,right-left+2,start-end+5,22);
  rope.mesh.geometry.dispose();
  rope.mesh.geometry=new T.PlaneGeometry(right-left+2,start-end+5,48,1);
  const vertices=rope.mesh.geometry.attributes.position;
  const rest=vertices.clone();
  function draw(state:Zipline) {
    for(let i=0;i<vertices.count;i++)
      vertices.setY(i,rest.getY(i)-cableDeflection(state,rest.getX(i)+(left+right)/2));
    vertices.needsUpdate=true;
  }
  for(let i=0;i<=span;i++){
    const r=rope.rect,v=height(i);
    r(i+22,v-1,1,3,ink);
    r(i+22,v,1,1,i%7<2 ? '#d87529' : gold);
  }
  // Hang a direction sign just below the cable.
  if(!airStart) {
    const sign=height(0)-38;
    r(26,sign-10,32,21,ink);r(28,sign-8,28,17,'#682331');
    r(28,sign+8,28,1,'#da7033');
    for(const u of [37,48]) for(let j=-6;j<=6;j++) {
      const x=u-Math.abs(j);
      r(x,sign+j,5,1,gold);r(x+1,sign+j,2,1,shine);
    }
  }
  if(line.signalX===undefined) return {terrainChanged,update:(_lit:boolean,state:Zipline)=>draw(state)};
  const x=line.signalX,y=cableY(line,x);
  const {rect:lamp,mesh:post}=panel(root,x,y,-.09,1.5,2,22);
  lamp(14,0,5,16,ink);lamp(15,1,2,13,gold);
  lamp(7,0,18,5,ink);lamp(8,1,15,3,'#b45525');lamp(10,3,11,1,gold);
  lamp(6,11,21,24,ink);lamp(8,13,17,20,'#b45525');
  lamp(10,15,13,16,'#3b1229');lamp(12,17,9,12,'#dc4521');
  for(let i=0;i<6;i++) lamp(4+i*2,33+i,25-i*4,2,i===1 ? gold : ink);
  lamp(14,39,5,4,gold);
  const {rect:fill,mesh}=panel(root,x,y,-.06,1.5,2,22);
  fill(8,1,15,2,shine);
  fill(10,15,13,16,'#ffb11a');fill(12,16,9,14,'#fff797');fill(14,17,5,12,'#ffffff');
  const aura=glow(texture,0xffbb27,4,4,x,y+1,.32,.82);
  root.add(aura);
  let launch:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined;
  if(line.transfer) {
    const {rect:arrow,mesh:cue}=panel(root,x+1.35,y+.5,-.08,1.4,1.4,22);
    launch=cue;
    for(const [w,color] of [[5,ink],[3,shine]] as const) for(let j=0;j<15;j++){
      arrow(8+j-w,7+j-w,2*w,2*w,color);
      arrow(22-w,21-j-w,2*w,2*w,color);
      arrow(22-j-w,21-w,2*w,2*w,color);
    }
  }
  const anchors=[post,mesh,aura].map(obj=>({obj,y:obj.position.y}));
  function update(lit:boolean,state:Zipline){
    draw(state);
    for(const a of anchors) a.obj.position.y=a.y-cableDeflection(state,x);
    mesh.visible=aura.visible=lit;
    if(launch) {
      const approach=x-(state.loadX ?? left);
      const ready=!!state.bend && approach<3 && approach>-.8;
      launch.scale.setScalar(ready ? 1.32 : 1);
      launch.material.color.setScalar(ready ? 2 : lit ? .5 : 1);
    }
  }
  return {terrainChanged,update};
}

export function zipPulley(root:T.Object3D) {
  const group=new T.Group();
  root.add(group);
  // Side grips sit either side of the miner's helmet, within arm's reach.
  const {rect:r}=panel(group,0,-20/22,1.5,1,28/22,22);
  r(7,7,8,14,'#170d20');r(9,9,4,10,'#ee9225');
  r(1,6,20,4,'#170d20');r(3,7,16,2,'#ffbd50');
  for(const u of [1,17]) {
    r(u,1,4,8,'#170d20');r(u+1,2,2,7,'#c36a21');
    r(u-1,0,6,4,'#170d20');r(u,1,4,2,'#ffd265');
  }
  for(const [size,color] of [[8,'#1c1022'],[6,'#ffae14'],[4,'#8a372a'],[2,'#ffef9f']] as const) {
    for(let i=-size;i<size;i++) {
      const h=Math.round(Math.sqrt(size*size-i*i));
      r(11+i,20-h,1,2*h,color);
    }
  }
  group.visible=false;
  return (line:Zipline|undefined,x:number)=>{
    group.visible=!!line;
    if(line) group.position.set(x,cableY(line,x),0);
  };
}

export function trailMarkers(root:T.Group,texture:T.Texture,level:AuthoredLevel,
  anchors:Anchors,arrows:ForestPlan['arrows']) {
  // The cutaways keep a recessed stone wall even after tunnelling into a ruin.
  const jungle=level.jungle;
  if(jungle?.rooms) {
    let left=0;
    for(const [right,top,material] of jungle.ground) {
      if(material===Material.Foundation) {
        const base=jungle.rooms.find(room=>room[0]===left)?.[2];
        if(base!==undefined) {
          const w=(right-left)*16,h=(top-base)*16;
          const {rect:r}=panel(root,(left+right)/2,base,-.9,right-left,top-base,16);
          r(0,0,w,h,'#08151e');
          const stone=['#102429','#132a2c','#183432','#12252d'];
          for(let y=0;y<h;y+=8) for(let x=y%16 ? -8 : 0;x<w;x+=16) {
            r(x,y,15,7,stone[Math.floor(noise(x,y)*4)]);
            r(x+1,y+6,13,1,'#234039');
            r(x+2,y+2,1,1,'#0e1e28');
          }
          for(let x=6;x<w;x+=48) {
            r(x,0,9,h,'#071922');r(x+1,0,6,h,'#1c3732');
            r(x+2,0,1,h,'#345044');
            for(let y=5;y<h;y+=27) {
              r(x-1,y,11,5,'#0d2024');r(x,y+3,9,1,'#776334');r(x+3,y,3,3,'#9b7a39');
            }
          }
        }
      }
      left=right;
    }
  }
  for(const {x,bottom,top} of level.ladders ?? []) {
    if(level.alpine?.id===124)continue; // Ice rungs appear only during the freeze.
    if(level.island?.id===210 && bottom===26)continue; // The mast moves with its ship.
    const height=top-bottom+1;
    const flooded=level.flood?.kind==='water' || !!level.layout.water[Math.floor(x)+bottom*(level.layout.width ?? WIDTH)];
    // The lagoon is opaque behind the cutaway. Put the rungs inside its
    // translucent front layer so players can see the climb back to shore.
    const z=level.island?.id===202 ? .67 : flooded ? LIQUID_FRONT+.03 : -.24;
    const {rect:r}=panel(root,x,bottom,z,1.36,height,22);
    for(const u of [3,22]) {
      r(u,0,5,height*22,'#1d101c');r(u+1,1,3,height*22-2,'#9b4a27');
      r(u+1,1,1,height*22-2,'#ef9848');
    }
    for(let j=4;j<height*22;j+=11) {
      r(1,j,28,5,'#2a1220');r(2,j+1,26,3,'#b56329');r(2,j+3,26,1,'#ffe091');
      for(const u of [3,22]){
        r(u,j-1,5,6,'#673224');r(u+1,j,3,5,'#d3904f');r(u+1,j+3,2,2,'#fff1a8');
      }
    }
  }
  for(const {x,y} of arrows) {
    const {rect:r,mesh}=panel(root,x,y,-.15,1.4,1.8,22);
    anchors.push({group:mesh,cell:Math.floor(x)+(y-1)*WIDTH});
    r(12,0,6,34,'#301727');r(13,0,3,33,'#965225');
    r(1,7,28,26,'#211120');r(2,8,26,24,'#78351e');r(2,30,26,2,'#d67c34');
    r(12,16,6,12,'#ffdf67');
    for(let i=0;i<9;i++) r(6+i,19-i,18-i*2,2,'#ffdf67');
  }
  if(!level.key) return;
  const {x,y}=level.key;
  const submerged=level.jungle && level.layout.water[Math.floor(x)+Math.floor(y)*(level.layout.width ?? WIDTH)]>0;
  const {rect:r,mesh}=panel(root,x,y-.5,submerged ? LIQUID_FRONT+.09 : .49,1.55,1,22);
  for(const [u,v,w,h] of [[2,6,4,10],[5,4,9,4],[5,14,9,4],[12,7,4,8],[14,9,17,4],[23,5,3,5],[28,4,3,6]]) {
    r(u-1,v-1,w+2,h+2,'#582021');r(u,v,w,h,'#ffab20');r(u,v+h-2,w,2,'#fff9a4');
  }
  const inSnow=level.alpine?.id===120;
  mesh.rotation.z=inSnow ? -.8 : .45;
  const light=glow(texture,0xffa52f,3.8,3.8,x,y,submerged ? LIQUID_FRONT+.05 : .37,.8);
  root.add(light);
  return {update(time:number,taken:boolean) {
    mesh.visible=light.visible=!taken && !(level.river?.id===155 && level.river.keySuspended);
    mesh.position.x=light.position.x=level.key!.x;
    light.position.y=level.key!.y;
    mesh.position.y=light.position.y+(inSnow ? .48 : .08+.12*Math.sin(time*3));
    snapActor(mesh);
    light.material.opacity=.65+.22*Math.sin(time*5);
  }};
}
