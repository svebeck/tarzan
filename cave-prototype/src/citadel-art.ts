import * as T from 'three';
import {panel} from './woodland-art.ts';
import {citadel,drawbridge,towerFlights} from './open-world.ts';
import {snapPixel} from './render-scale.ts';

const ink='#170e24',bronze='#a85a37',gold='#ffc05b',steel='#756582';

// A cutaway of the royal apartments. The masonry and walkways are part of
// the diggable terrain. These windows and hangings sit on the back wall.
export function citadelArt(parent:T.Group) {
  const root=new T.Group();
  parent.add(root);
  for(const [x,roof] of [[citadel.left,119],[315,119]]) {
    const {rect:r}=panel(root,x+5,96,-1.2,10,roof-96,22);
    for(let j=0;j<(roof-96)*22;j+=9) {
      r(0,j,220,9,ink);
      for(let i=(j%2 ? -10 : 0);i<220;i+=20) {
        r(i,j,19,8,(i+j)%3===0 ? '#24152c' : '#21132a');
        r(i,j+7,19,1,'#31203b');
      }
    }
    for(const [bottom,h] of [[0,154],[154,110],[308,154]]) {
      for(const mid of [42,110,178]) {
        const y=bottom+16;
        for(let i=0;i<19;i++) {
          const height=h-62+i+Math.floor(i*i/40);
          r(mid-21+i,y-4,43-2*i,height+9,i<3 ? ink : i<6 ? '#663149' : '#aa4339');
          if(i>=8) {
            r(mid-21+i,y,43-2*i,height-2,'#aa412b');
            r(mid-21+i,y,43-2*i,Math.floor(height*.6),'#dd7838');
          }
        }
        for(const t of [-6,4]) r(mid+t,y,3,h-42,'#682238');
        for(let v=13;v<h-60;v+=22) r(mid-13,y+v,27,3,'#812a39');
        r(mid-25,y-7,51,7,ink);r(mid-24,y-3,49,2,bronze);
      }
    }
    // Recessed stone jamb at each entrance to the main hall.
    const side=x===citadel.left ? 207 : 0;
    for(let j=0;j<396;j+=22){
      r(side,j,13,22,ink);
      r(side+1,j+1,11,21,'#492439');
      r(side+3,j+1,6,21,'#301a31');
      r(side+1,j+20,11,2,'#73364a');
    }
  }
  const fixtures:{mesh:T.Mesh,x:number,y:number}[]=[];
  // A low brass rail behind the player follows each physical flight.
  for(const {x,y,dir,count} of towerFlights)for(const east of [false,true]){
    const start=east ? 602-x-.5 : x+.5;
    const facing=east ? -dir : dir;
    const center=start+facing*(count-1)/2;
    const {mesh,rect:r}=panel(root,center,y-.5,-.4,count,count+1,22);
    mesh.scale.x=facing;
    fixtures.push({mesh,x:Math.floor(start),y});
    for(let i=0;i<=(count-1)*22;i++){
      const u=11+i,v=11+i;
      if(i%11===0){
        r(u-2,v-5,5,27,ink);
        r(u-1,v-4,2,25,'#874042');
        r(u-2,v+9,5,3,bronze);
        r(u-1,v+11,3,1,gold);
      }
      r(u,v+19,1,6,ink);
      r(u,v+21,1,3,bronze);
      r(u,v+24,1,1,'#efa855');
    }
    for(const i of [0,(count-1)*22]){
      r(6+i,6+i,11,31,ink);
      r(8+i,7+i,7,28,'#76313a');
      r(9+i,7+i,2,28,bronze);
      r(5+i,31+i,13,4,ink);r(6+i,33+i,11,2,gold);
      r(8+i,37+i,7,4,bronze);r(10+i,40+i,3,3,gold);
    }
  }
  for(const [x,y] of [[282,108],[320,108],[296,114],[307,114]]) {
    const {rect:r}=panel(root,x,y-4,-.79,2,4,22);
    for(let u=4;u<40;u++) {
      const notch=Math.round(Math.abs(u-22)*.69);
      r(u,14-notch,1,73+notch,u===4 || u===39 ? bronze : u%14<6 ? '#771631' : '#a51f35');
      r(u,17-notch,1,2,gold);
    }
    r(0,83,44,5,ink);r(1,85,42,2,gold);
    for(let i=0;i<17;i++) {
      const width=2*Math.min(i,16-i);
      r(21-width/2,43+i*2,width+2,2,gold);
      if(width>5) r(24-width/2,43+i*2,width-4,2,'#78142f');
    }
    r(21,46,2,25,gold);
  }
  // Four-poster beds and the chests at their feet distinguish the two
  // private rooms from the open guard galleries above them.
  for(const x of [282,320]) {
    const {mesh,rect:r}=panel(root,x,110,-.7,4,3.5,22);
    fixtures.push({mesh,x,y:110});
    r(9,8,66,8,ink);r(10,9,64,5,bronze);
    r(9,15,65,8,'#ffdc9b');r(10,22,18,4,'#fff0c6');
    r(28,14,46,9,'#a2213d');r(31,13,39,2,gold);
    for(const u of [6,72]) {
      r(u,0,6,68,ink);r(u+1,2,3,65,bronze);r(u+1,63,4,5,gold);
    }
    r(2,56,81,6,ink);r(3,60,78,2,gold);
    for(let i=0;i<76;i++) {
      const length=6+Math.round(6*Math.abs(Math.sin(i*.125)));
      r(5+i,56-length,1,length,'#841234');r(5+i,56-length,1,2,gold);
    }
    for(const u of [9,61]) for(let i=0;i<10;i++) {
      const len=36-i*2;
      r(u+i,50-len,1,len,i%4<2 ? '#ad1b38' : '#720e32');
    }
    r(59,0,25,17,ink);r(61,1,21,14,'#80402a');r(61,7,21,2,ink);
    for(const u of [63,78]) r(u,2,2,13,gold);
    r(69,6,5,5,gold);r(71,7,1,2,ink);
  }
  const standards=[[282,120],[289,117],[313,117],[320,120]].map(([x,y])=>{
    const {mesh,rect:r}=panel(root,x+1.4,y,-.55,3.8,4,22);
    r(8,0,5,85,ink);r(9,0,2,85,bronze);r(10,0,1,85,gold);
    r(7,81,7,5,ink);r(8,82,5,3,gold);r(9,85,3,3,gold);
    for(let i=0;i<64;i++) {
      const notch=Math.max(0,i-48);
      const v=46+Math.round(3*Math.sin(i*.14));
      const cloth=i%24<11 ? '#a2213d' : '#751731';
      r(13+i,v,1,17-notch,ink);
      r(13+i,v+16+notch,1,17-notch,ink);
      r(13+i,v+1,1,16-notch,cloth);
      r(13+i,v+16+notch,1,16-notch,cloth);
      r(13+i,v+2,1,2,bronze);r(13+i,v+29,1,2,gold);
    }
    for(let i=0;i<11;i++) {
      r(24+i,61-Math.min(i,10-i)*2,1,3,gold);
      r(24+i,61+Math.min(i,10-i)*2,1,3,gold);
    }
    return {mesh,x,y};
  });
  // The actual hinge and the physics body share the same angle and pivot.
  const {length,x,y}=drawbridge;
  const hinge=new T.Group();
  hinge.position.set(x,y,0);
  root.add(hinge);
  const deck=panel(hinge,-length/2,-.25,.25,length,.5,22);
  deck.rect(0,0,length*22,11,ink);
  for(let u=0;u<length*22;u+=11) {
    deck.rect(u,2,10,8,'#743425');deck.rect(u,5,10,5,'#b55a2b');
    deck.rect(u,8,10,2,'#e69b4c');
    if(u%44===0) {
      deck.rect(u,0,6,11,ink);deck.rect(u+1,1,4,9,steel);deck.rect(u+2,5,2,2,gold);
    }
  }
  const chain=panel(root,0,-.12,-.18,15,.24,22);
  for(let u=0;u<330;u+=7) {
    chain.rect(u,0,7,5,ink);chain.rect(u,2,6,2,steel);chain.rect(u+2,3,3,1,gold);
  }
  // Distant fortified skyline. Its apparent size and scroll speed increase
  // on approach until the real gatehouse takes over.
  const skyline=panel(root,0,0,-6,10,9,22);
  const r=skyline.rect;
  const shade='#8d4251',stone='#ad5753',sun='#ef9665',dark='#683152';
  // Light-facing masonry, parapets and slit windows stand against the dunes.
  function turret(u:number,w:number,h:number,spire=false) {
    r(u,0,w,h,shade);
    r(u+2,0,Math.floor(w*.32),h,stone);
    r(u,0,2,h,sun);
    for(let j=h-8;j>8;j-=18) {
      r(u,j,w,2,dark);
      r(u,j+2,w,1,stone);
      for(let k=u+4;k<u+w-3;k+=7) {
        r(k-1,j-12,4,8,dark);r(k,j-12,2,7,'#ffb74c');
        r(k,j-9,1,3,'#ffeb9c');
      }
    }
    r(u-2,h-4,w+4,5,dark);r(u-2,h-1,w+4,2,stone);
    if(spire) {
      for(let k=0;k<w/2+2;k++){
        r(u-2+k,h+2*k,w+4-2*k,2,dark);r(u-2+k,h+2*k,2,2,sun);
      }
    } else for(let k=u-2;k<u+w+1;k+=6) {
      r(k,h,4,4,dark);r(k,h+3,4,1,sun);
    }
    const pole=u+Math.floor(w/2),top=spire ? h+w+2 : h;
    r(pole,top,1,20,dark);
    for(let k=0;k<15;k++) r(pole+1+k,top+11+Math.floor(k/4),1,8-Math.floor(k/2),'#b52435');
  }
  turret(38,15,80,true);turret(162,15,78,true);
  turret(85,47,105);
  turret(69,18,106,true);turret(128,18,106,true);
  turret(22,171,54);
  turret(19,24,70);turret(175,24,70);
  turret(90,35,75);
  for(let u=0;u<220;u++) {
    const h=Math.round(24+7*Math.sin(u*.07)+2*Math.cos(u*.35)+Math.sin(u*1.83));
    r(u,0,1,h,'#b05650');r(u,h,1,1,'#ed9060');
    r(u,0,1,Math.floor(h*.55),'#994a48');
  }
  // Sink the base into the desert haze, including when flying over a dune.
  const silhouette=skyline.mesh;
  const canvas=silhouette.material.map!.image as HTMLCanvasElement;
  const ctx=canvas.getContext('2d')!;
  const haze=ctx.createLinearGradient(0,canvas.height-62,0,canvas.height);
  haze.addColorStop(0,'#000');haze.addColorStop(1,'#0000');
  ctx.globalCompositeOperation='destination-in';
  ctx.fillStyle=haze;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  silhouette.material.transparent=true;
  silhouette.material.alphaTest=0;
  silhouette.material.depthWrite=false;
  function update(cx:number,cy:number,angle:number) {
    const away=Math.abs(cx-301);
    root.visible=away<88 && cy>76;
    if(!root.visible) return;
    hinge.rotation.z=angle;
    const dx=(length-.3)*Math.cos(angle),dy=9+(length-.3)*Math.sin(angle);
    chain.mesh.position.set(x-dx/2,y+9-dy/2,-.18);
    chain.mesh.scale.x=Math.hypot(dx,dy)/15;
    chain.mesh.rotation.z=Math.atan2(dy,dx);
    silhouette.visible=away>39 && away<73 && cy>91 && cy<120;
    if(silhouette.visible) {
      const far=(away-39)/34;
      silhouette.position.set(snapPixel(cx+Math.sign(301-cx)*(2+far*10)),snapPixel(cy-1.6),-6);
      silhouette.scale.setScalar(1.22-far*.63);
      silhouette.material.opacity=.86*T.MathUtils.smoothstep(away,39,45)*(1-T.MathUtils.smoothstep(away,57,73))*
        T.MathUtils.smoothstep(cy,91,97)*(1-T.MathUtils.smoothstep(cy,109,120));
    }
  }
  return {update,fixtures:fixtures.concat(standards)};
}
