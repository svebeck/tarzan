import type {BossIntro} from './boss-intro.ts';
import * as T from 'three';
import {glow} from './art.ts';
import {ART_PIXELS as px,CAMERA_LIFT,CAMERA_DISTANCE} from './render-scale.ts';
import {burstAt,revealSeconds,type BossEnding} from './boss-ending.ts';
import type {BossId} from './enemy-catalog.ts';

// Pale cores, saturated edges. Each scattering motif is plotted at native scale.
const motifs={
  centipede:[0x17cfd3,0xffcf67,['.hhh.','hccch','hcwch','hccch','.hhh.']],
  bear:    [0xff9430,0xffde60,['....w','..wwh','.wwhh','whhc.','hc...']],
  webSpider:[0xb061ff,0xf5c0ff,['..w..','.whh.','wh.ch','.hhc.','..c..']],
  serpent: [0x13d99b,0xc0ff63,['..w..','.whh.','whchh','.hhc.','..c..']],
  yeti:    [0x49cfff,0xc4faff,['h.w.h','.hwh.','hwwwh','.hwh.','h.h.h']],
  captain: [0x2dbeff,0xffdd59,['.hhh.','hwwhc','hwhhc','hhhhc','.ccc.']],
  pharaoh: [0xff9f22,0xffea75,['..w..','.wwh.','whhhc','.hhc.','..c..']],
  wizard:  [0x8e59ff,0x6dffff,['..h..','.hwh.','hwwwc','.hwc.','..c..']],
  king:    [0xffaf35,0xffe994,['w.w.w','hwwwh','chhhc','.ccc.']],
  demon:   [0x9e49ff,0xffb937,['...h.','..hh.','.hh.h','hhwwh','chwhc','.ccc.']]
} as const satisfies Record<BossId,readonly [number,number,readonly string[]]>;

const {smoothstep,lerp}=T.MathUtils;
export function bossEndingArt(texture:T.Texture){
  const group=new T.Group();
  const aura=glow(texture,0xffffff,1,1,0,0,2,.8);
  const flash=glow(texture,0xffffff,1,1,0,0,2.1,1);
  aura.renderOrder=10;
  flash.renderOrder=11;
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false});
  const sparks=new T.InstancedMesh(new T.PlaneGeometry(),material,1024);
  sparks.frustumCulled=false;
  sparks.renderOrder=12;
  const z=2.2;
  sparks.position.set(0,z*CAMERA_LIFT/CAMERA_DISTANCE,z);
  const matrix=new T.Matrix4(),ink=new T.Color();
  group.add(aura,flash,sparks);
  group.visible=false;
  // Rectangles start and end on integer pixel boundaries, even as the
  // camera follows the stream. All sparks share one draw call.
  function rect(x:number,y:number,w:number,h:number,color:number){
    const left=Math.round(x*px-w/2),bottom=Math.round(y*px-h/2);
    matrix.makeScale(w/px,h/px,1).setPosition((left+w/2)/px,(bottom+h/2)/px,0);
    sparks.setMatrixAt(sparks.count,matrix);
    sparks.setColorAt(sparks.count++,ink.setHex(color));
  }
  function star(x:number,y:number,r:number,color:number){
    rect(x,y,r*2+1,1,color);
    rect(x,y,1,r*2+1,color);
    if(r>2)rect(x,y,3,3,0xfffce0);
  }
  // Share the defeat sequence's pixel batch and each guardian's palette.
  function present(intro:BossIntro){
    const {act,progress:t,impact,pose,actors}=intro;
    const [rim,hot]=motifs[act==='guards' ? 'king' : act];
    const {x,y}=intro.focus;
    const magic=act==='wizard' || act==='pharaoh' || act==='demon';
    aura.position.set(x,y,2);
    aura.material.color.setHex(rim);
    aura.scale.setScalar(5+3*impact);
    aura.material.opacity=pose*.24+impact*.42;
    for(const m of actors){
      // A vortex of sand, sorcery or cinders. Two opposing streams wind
      // up from the floor and scatter over the lifted weapon or wings.
      if(magic){
        for(let i=0;i<60;i++){
          const h=(i*.373+t*1.63)%1;
          const a=h*7+t*11+i%2*Math.PI;
          const radius=(act==='demon'?3.4:2.1)*(.35+Math.sin(h*3)*.65);
          const size=Math.round((1-h*.65)*pose*(i%4?3:6));
          if(size)rect(m.x+Math.sin(a)*radius,m.y+h*(act==='demon'?5.7:4.2),size,size,i%3?rim:hot);
        }
      }
      // Two fans of snow, leaves, silk or splinters at touchdown.
      for(let i=0;i<48;i++){
        const life=(t-.435-i%7*.006)/(.18+i%5*.023);
        if(life<=0 || life>=1)continue;
        const sign=i%2?1:-1;
        const a=m.x+sign*(.26+life*(1.3+(i*17%19)*.14));
        const high=act==='yeti' ? 2.8 : act==='serpent' ? 1.9 : 1.3;
        const b=m.y+.09+4*life*(1-life)*high*(.18+(i*7%13)/15);
        const size=Math.ceil((1-life)*(i%4?3:5));
        if(act==='king' || act==='guards'){
          if(i%4===0)star(a,b+1.4,size,hot);
        }
        else if(act==='webSpider' || act==='yeti')rect(a,b,size,size,i%3?hot:0xffffff);
        else rect(a,b,size+1,size,i%3?rim:hot);
      }
    }
  }
  function update(scene?:BossEnding,drop?:{x:number;y:number;age:number},intro?:BossIntro){
    group.visible=!!scene || !!drop || !!intro;
    if(!group.visible)return;
    flash.visible=!!scene;
    sparks.count=0;
    if(intro){
      present(intro);
      sparks.instanceMatrix.needsUpdate=true;
      if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true;
      return;
    }
    if(drop){
      const f=drop.age/revealSeconds;
      aura.material.color.setHex(0xffca52);
      aura.material.opacity=1-f;
      aura.scale.setScalar(4.6-f*1.6);
      aura.position.set(drop.x,drop.y+.12,2);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,r=.58+f*.79;
        star(drop.x+r*Math.cos(a),drop.y+r*Math.sin(a)+f*.62,Math.ceil(3*(1-f)),0xffee8a);
      }
      sparks.instanceMatrix.needsUpdate=true;
      if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true;
      return;
    }
    if(!scene)return;
    const {id,age:t,origin,destination,duration}=scene;
    const [rim,hot,shape]=motifs[id];
    const big=id==='demon' ? 1.4 : 1;
    const start=scene.flightStart,flight=scene.flightAt(t);
    const {x,y:base}=scene.point,y=base+2.35*Math.sin(Math.PI*flight);
    const gather=smoothstep(t,.12,burstAt),blast=Math.max(0,1-Math.abs(t-burstAt)*3.2);
    const dim=1-smoothstep(t,duration-.12,duration);
    aura.position.set(x,y+.13,2);
    aura.material.color.setHex(rim);
    aura.scale.setScalar((3+5*gather+blast*6-4*smoothstep(t,burstAt,burstAt+.6))*big);
    aura.material.opacity=dim*(.42+.54*gather);
    flash.position.set(x,y+.13,2.1);
    flash.material.color.setHex(hot);
    flash.scale.setScalar(1+gather*1.6+7*blast);
    flash.material.opacity=dim;
    // Small separate flares travel across the silhouette as it buckles.
    for(let i=0;i<5;i++){
      const flare=Math.max(0,1-Math.abs(t-.17-i*.16)*7);
      if(flare)star(x+Math.sin(i*9.5+1)*1.12*big,y+Math.cos(i*4)*.58,Math.ceil(flare*8),hot);
    }
    for(let i=0;i<50;i++){
      const f=(t-i*.012)/.52;
      if(f<=0 || f>=1)continue;
      const a=i*2.4+f*1.6,r=(1-f)*(2.1+i%6*.26)*big;
      rect(x+r*Math.cos(a),y+r*Math.sin(a)*.67,2,2,i%3 ? hot : 0xffffff);
    }
    // A shower of coins, frost, leaves or magic. Ballistic arcs spread
    // above the floor, then the light gathers and arcs to the actual loot.
    for(let i=0;i<94;i++){
      const f=(t-burstAt-(i%7)*.016)/(duration-burstAt-.18);
      if(f<0 || f>=1)continue;
      const a=i*2.4,r=(1-Math.pow(1-f,4))*(2.5+i%13*.22)*big;
      const u=origin.x+r*Math.sin(a),v=origin.y+r*(.65+.55*Math.cos(a))-5.1*f*f;
      if(v<scene.boss.y+.05)continue;
      if(i<18 && f<.77){
        for(const [row,line] of shape.entries())for(let j=0;j<line.length;j++){
          const c=line[j];
          if(c!=='.')rect(u+(j-2)/px,v+(2-row)/px,1,1,c==='w'?0xffffff:c==='h'?hot:rim);
        }
      }else if(i%6===0)star(u,v,Math.ceil(3*(1-f)),hot);
      else rect(u,v,f<.64?2:1,Math.ceil(3*(1-f)),i%3?rim:hot);
    }
    // Secondary starbursts break out from the core in a staggered cascade.
    for(let i=0;i<(id==='demon'?11:6);i++){
      const f=(t-burstAt-.04-i*.105)/.6;
      if(f<=0 || f>=1)continue;
      const a=i*2.4+.2;
      const cx=origin.x+Math.cos(a)*2.65*big,cy=origin.y+(.98+Math.sin(a)*1.25)*big;
      star(cx,cy,Math.ceil(9*(1-f)),0xfffee4);
      for(let j=0;j<9;j++){
        const angle=j*.698+i;
        for(let k=0;k<3;k++){
          const r=(f-k*.032)*(2.2-f)*big;
          const h=cy+Math.sin(angle)*r;
          if(r<=0 || h<scene.boss.y)continue;
          const d=f>.6 || k===2 ? 1 : 2;
          rect(cx+Math.cos(angle)*r,h,d,d,k===0?0xffffff:k===1?hot:rim);
        }
      }
    }
    if(t>start){
      for(let i=1;i<=38;i++){
        const f=scene.flightAt(t-i*.006);
        const h=Math.sin(Math.PI*f);
        rect(lerp(origin.x,destination.x,f)+Math.sin(i*7)*i*.012*h,
          lerp(origin.y,destination.y,f)+h*(2.35+Math.cos(i*5)*i*.012),2,2,i%3?hot:rim);
      }
    }
    const size=Math.round(dim*(gather*6+blast*20+flight*3));
    if(size>0){
      star(x,y,size,0xffffff);
      if(size>5)rect(x,y,5,5,0xffffff);
    }
    sparks.instanceMatrix.needsUpdate=true;
    if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true;
  }
  return {group,update};
}
