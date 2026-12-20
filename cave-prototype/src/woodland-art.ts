import * as T from 'three';
import { glow, noise, LIQUID_FRONT } from './art.ts';
import { HEIGHT, WIDTH, Material } from './generator.ts';
import type { AuthoredLevel } from './game.ts';
import { cableDeflection,cableY, type ForestPlan, type Zipline } from './woodlands.ts';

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
  function crown(cx:number,cy:number) {
    for(const dir of [-1,1]) for(let i=0;i<72;i++){
      const h=cy-60+i*.68+5*Math.sin(i/13),w=Math.ceil(24-i*.29);
      rect(cx+i*dir,h,1,w,'#311527');
      rect(cx+i*dir,h+w-3,1,4,'#65302b');
      if(i>22 && noise(i,dir)<.12) rect(cx+i*dir,h-13,1,16,'#3c512a');
    }
    const leaves=['#41132c','#6e1932','#ac2630','#dc4823','#ff8823','#ffd34c'];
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
          if(k>depth-4 && noise(j,i)>.65) rect(cx+dx+j,top-k-3,2,2,leaves[tone+1]);
        }
      }
    }
  }
  function supportTree(cx:number,cy:number) {
    const base=plan.surface[Math.floor(cx/s)]*s;
    const bark=['#221022','#38152a','#57212a','#7f3026','#ad4a21'];
    for(let v=base;v<cy;v++) {
      const radius=Math.round(12+noise(cx,3)*5+(cy-v)*.025+Math.max(0,base+20-v)*.7);
      const bend=3*Math.sin(v*.047+cx);
      for(let u=-radius;u<=radius;u++) {
        const groove=Math.floor((u+2*Math.sin(v*.094+u*.14))/4);
        const light=.5-u/radius*.4+noise(groove,cx)*.7+noise(u,Math.floor(v/18))*.45;
        const tone=Math.abs(u)>radius-2 ? 0 : Math.floor(light*2.35);
        rect(cx+bend+u,v,1,1,bark[tone]);
      }
    }
    crown(cx,cy);
  }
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
    for(const dir of [-1,1]) for(let i=0;i<(right-left)*s*.43;i++) {
      const v=y*s-13-((right-left)*s*.43-i)*.76;
      rect(cx+i*dir,v,2,9,'#211023');rect(cx+i*dir,v+2,2,5,'#803324');
      rect(cx+i*dir,v+6,2,1,'#da702c');
    }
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

function timberWalk(root:T.Group,{left,right,y,bridge}:ForestPlan['decks'][number],anchors:Anchors) {
  const ink='#241020';
  for(let x=left;x<right;x++) {
    const {rect:r,mesh}=panel(root,x+.5,y-1,.69,1,1,22);
    anchors.push({group:mesh,cell:x+(y-1)*WIDTH});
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

export function cableArt(root:T.Group,texture:T.Texture,line:Zipline,airStart=false) {
  const {left,right,start,end}=line,span=(right-left)*22;
  const {rect:r}=panel(root,(left+right)/2,end-3.45,-.18,right-left+2,start-end+5,22);
  const ink='#210e24',gold='#ffb020',shine='#fff9ab';
  const height=(i:number)=>Math.round((cableY(line,left+i/22)-end+3.45)*22);
  for(const i of [0,span]) {
    const u=i+22,h=height(i);
    if(i===0 ? airStart : line.transfer) {
      const x=i===0 ? u-22 : u;
      r(x,h-5,22,10,ink);r(x,h-3,22,6,'#924324');r(x,h+1,22,2,gold);
    } else {
      r(u-6,h-76,13,90,ink);r(u-4,h-76,9,88,'#8a3922');r(u-4,h-76,2,88,'#d66820');
      for(const v of [-69,-18,8]) {
        r(u-8,h+v,17,7,ink);r(u-6,h+v+2,13,4,'#af5522');r(u-6,h+v+5,12,1,shine);
      }
    }
    r(u-10,h-8,21,17,ink);r(u-8,h-6,17,13,'#80321d');
    r(u-6,h-4,13,9,gold);r(u-4,h-3,9,7,ink);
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
  if(line.signalX===undefined) return (_lit:boolean,state:Zipline)=>draw(state);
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
  return (lit:boolean,state:Zipline)=>{
    draw(state);
    for(const a of anchors) a.obj.position.y=a.y-cableDeflection(state,x);
    mesh.visible=aura.visible=lit;
    if(launch) {
      const approach=x-(state.loadX ?? left);
      const ready=!!state.bend && approach<3 && approach>-.8;
      launch.scale.setScalar(ready ? 1.32 : 1);
      launch.material.color.setScalar(ready ? 2 : lit ? .5 : 1);
    }
  };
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
    const flooded=level.flood?.kind==='water' || !!level.layout.water[Math.floor(x)+bottom*WIDTH];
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
  const {rect:r,mesh}=panel(root,x,y-.5,.49,1.55,1,22);
  for(const [u,v,w,h] of [[2,6,4,10],[5,4,9,4],[5,14,9,4],[12,7,4,8],[14,9,17,4],[23,5,3,5],[28,4,3,6]]) {
    r(u-1,v-1,w+2,h+2,'#582021');r(u,v,w,h,'#ffab20');r(u,v+h-2,w,2,'#fff9a4');
  }
  const inSnow=level.alpine?.id===120;
  mesh.rotation.z=inSnow ? -.8 : .45;
  const light=glow(texture,0xffa52f,3.8,3.8,x,y,.37,.8);
  root.add(light);
  return {update(time:number,taken:boolean) {
    mesh.visible=light.visible=!taken;
    light.position.y=level.key!.y;
    mesh.position.y=light.position.y+(inSnow ? .48 : .08+.12*Math.sin(time*3));
    light.material.opacity=.65+.22*Math.sin(time*5);
  }};
}
