import * as T from 'three';
import { glow, noise } from './art.ts';
import { HEIGHT, WIDTH, Material } from './generator.ts';
import type { AuthoredLevel } from './game.ts';
import type { ForestPlan } from './woodlands.ts';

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

export function woodlandArt(root:T.Group,plan:ForestPlan) {
  // A single rear plane keeps earth behind excavated tiles. Root strands,
  // timbers and foliage are painted once, independent of terrain rebuilds.
  const s=12;
  const {rect}=panel(root,WIDTH/2,0,-1.2,WIDTH,HEIGHT,s);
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
  for(const tree of plan.trees) {
    const cx=(tree.x+tree.width/2)*s,cy=tree.top*s;
    // Keep a dark inner layer behind bark as the player cuts a passage.
    for(let i=0;i<tree.width*s;i++){
      rect(tree.x*s+i,tree.y*s,1,cy-tree.y*s,earth[Math.floor(noise(i,7)*3)]);
    }
    for(const dir of [-1,1]) for(let i=0;i<72;i++){
      const h=cy-60+i*.68+5*Math.sin(i/13),w=Math.ceil(24-i*.29);
      rect(cx+i*dir,h,1,w,'#311527');
      rect(cx+i*dir,h+w-3,1,4,'#65302b');
      if(i>22 && noise(i,dir)<.12) rect(cx+i*dir,h-13,1,16,'#3c512a');
    }
    const leaves=['#41132c','#6e1932','#ac2630','#dc4823','#ff8823','#ffd34c'];
    for(let i=0;i<88;i++){
      const dx=noise(i,34)*164-82;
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

export function trailMarkers(root:T.Group,texture:T.Texture,level:AuthoredLevel,
  anchors:{group:T.Object3D;cell:number}[],arrows:ForestPlan['arrows']) {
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
    const height=top-bottom+1;
    const {rect:r}=panel(root,x,bottom,-.24,1.36,height,22);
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
  mesh.rotation.z=.45;
  const light=glow(texture,0xffa52f,3.8,3.8,x,y,.37,.8);
  root.add(light);
  return {update(time:number,taken:boolean) {
    mesh.visible=light.visible=!taken;
    mesh.position.y=y+.08+.12*Math.sin(time*3);
    light.material.opacity=.65+.22*Math.sin(time*5);
  }};
}
