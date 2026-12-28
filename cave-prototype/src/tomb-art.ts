import * as T from 'three';
import {glow} from './art.ts';
import {lockStamp} from './locksmith-art.ts';
import {stairs} from './deep-world.ts';
import type {Game} from './game.ts';
import {panel} from './woodland-art.ts';
import {ART_PIXELS as px,snapPixel} from './render-scale.ts';
import {center,floor,span,smooth,tombRunes} from './tomb.ts';

export const plinth=290;
const socketY=76;
const inks=tombRunes.map(r=>r.color);
const sockets=[-40,0,40];
const runes=tombRunes.map(r=>r.rows);
type Paint=ReturnType<typeof panel>['rect'];
function stamp(r:Paint,rows:readonly string[],colors:string[],cx:number,base:number){
  rows.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v!=='.')r(cx-(row.length>>1)+i,base+rows.length-1-j,1,1,colors[Number(v)-1]);
  }));
}
const face=[
'.........3.........',
'2.......343.......2',
'32..2...343...2..23',
'332.32.23332.23.233',
'.33233233233233233.',
'.23223322222332232.',
'..222233343332222..',
'..134333121333431..',
'..122222121222221..',
'...1111123211111...',
'...3322212122233...',
'..232111111111232..',
'..232451121154232..',
'..132225121522231..',
'...2322111112232...',
'...1222131312221...',
'....12123332121....',
'....13221112231....',
'.....123232321.....',
'......1222221......',
'.......11111.......'
];

export function tombArt(texture:T.Texture,preview:boolean){
  const scene=new T.Group(),root=new T.Group();
  scene.add(root);
  // One medallion on each landing-side face of the stone pier.
  const stamps=stairs.map(({y,dir})=>{
    const stamp=lockStamp();
    stamp.group.position.set(275+dir*1.25,y-1.6,-.76);
    scene.add(stamp.group);
    return stamp;
  });
  root.position.set(center,floor,0);
  const gold='#e29949',high='#ffda82',bronze='#994934',dark='#190f22';
  function board(x:number,y:number,z:number,w:number,h:number){
    return panel(root,x/px,y/px,z,w/px,h/px,px);
  }
  // A hanging reliquary stays visible above the walkable floor.
  const hang=board(0,87,-.56,170,208).rect;
  for(const x of [18,152])for(let i=0;i<26;i++){
    const y=i*8,w=i%2?2:6;
    hang(x-w/2-1,y,w+2,11,dark);hang(x-w/2,y+2,w,8,bronze);
    hang(x-w/2,y+3,1,6,gold);
    if(w===6)hang(x-1,y+3,2,6,dark);
  }
  const front=board(0,0,-.24,208,156).rect;
  function trim(x:number,y:number,w:number,h:number){
    front(x,y,w,h,dark);front(x+1,y+2,w-2,h-3,bronze);
    front(x+2,y+h-4,w-4,2,gold);front(x+3,y+h-3,Math.floor(w*.4),1,high);
    front(x+2,y+2,w-4,1,'#612733');
    for(let i=5;i<w-4;i+=12){
      front(x+i,y+3,1,2,'#733037');
      front(x+i+1,y+3,1,2,'#cf753f');
    }
  }
  for(const side of [-1,1]){
    const x=104+side*67;
    for(let i=-9;i<=9;i++){
      const foot=25+Math.abs(i)+((i+10)*11%4);
      front(x+i,foot,1,70-foot,Math.abs(i)===9?bronze:i<0?'#802039':'#5f172e');
      front(x+i,foot+3,1,1,gold);
    }
    trim(x-12,85,24,7);
    trim(x-8,68,16,13);
    front(x-5,71,10,7,dark);
    front(x-3,73,6,4,gold);
  }
  front(41,56,126,40,dark);front(43,58,122,36,'#4e2d43');
  for(let i=0;i<12;i++){
    const x=45+i*10;
    front(x,60,8,31,'#342038');front(x+2,62,2,27,bronze);
  }
  for(const y of [52,91])trim(36,y,136,9);
  for(let i=0;i<5;i++)trim(47+i*9,99+i*4,114-i*18,6);
  function diamond(r:Paint,x:number,y:number,size:number){
    for(let j=-size;j<=size;j++){
      const d=size-Math.abs(j);
      r(x-d,y+j,d*2+1,1,dark);
      if(d>1)r(x-d+2,y+j,d*2-3,1,j>=0?gold:bronze);
      if(d>3)r(x-d+4,y+j,d*2-7,1,'#27162b');
    }
  }
  diamond(front,104,111,21);
  stamp(front,face,[dark,bronze,gold,high,'#ff5538'],104,101);
  for(const [i,dx] of sockets.entries()){
    diamond(front,104+dx,socketY,20);
    stamp(front,runes[i],['#593444','#8d5760','#b17d69'],104+dx,socketY-5);
  }

  // The two halves of the crown part at the seam. Crop each outer edge
  // as the slab travels into the stone, keeping every rivet at pixel scale.
  const length=span*px;
  const slabs=[-1,1].map(side=>{
    const {mesh,rect}=board(side*length/2,-22,.14,length,22);
    const r:Paint=(x,y,w,h,t)=>rect(side>0?x:length-x-w,y,w,h,t);
    r(0,0,length,22,dark);
    for(let i=0;i<span;i++){
      const x=i*22+1;
      r(x,2,21,19,'#412c43');r(x,5,21,12,'#644355');r(x,6,21,1,'#8e5961');
      r(x,7,2,10,'#936675');r(x+3,8,15,7,'#291c32');
      r(x+4,8,13,6,'#51334a');
      r(x+7,9,6,5,dark);r(x+8,10,4,4,bronze);r(x+9,12,2,2,high);
      for(const y of [2,17]){
        r(x,y,21,4,bronze);r(x,y+2,21,2,gold);r(x+1,y+3,14,1,high);
      }
    }
    // A brass locking collar and inlaid chevrons at the central joint.
    for(let y=0;y<22;y++){
      const width=17-Math.abs(y-11);
      r(0,y,width,1,dark);r(1,y,width-3,1,gold);r(2,y,width-6,1,bronze);
      if(width>9)r(2,y,width-9,1,'#411935');
    }
    for(let y=-6;y<=6;y++)r(1,11+y,Math.ceil((7-Math.abs(y))*.65),1,high);
    for(const x of [20,27])for(let y=-4;y<=4;y++)r(x-Math.abs(y),11+y,2,1,gold);
    const edge=board(side*(length+6),-27,.55,21,28).rect;
    edge(0,1,21,26,dark);edge(2,3,17,23,bronze);
    edge(3,5,15,18,'#38243a');edge(2,24,17,2,high);
    for(const y of [6,12,18]){edge(5,y,11,3,bronze);edge(5,y+2,11,1,gold)}
    return {mesh,side};
  });
  const seal=glow(texture,0xffaf39,3,2,0,-.45,.46,0);
  root.add(seal);
  const pedestal=board((plinth-center)*px,0,-.27,32,17);
  pedestal.mesh.visible=preview;
  const stand=pedestal.rect;
  stand(6,0,20,16,dark);stand(9,1,14,14,'#7c4052');
  for(const y of [1,11]){stand(2,y,28,5,dark);stand(4,y+1,24,3,bronze);stand(4,y+3,24,1,high)}
  stand(14,7,4,3,gold);
  const gems=runes.map((rows,i)=>{
    const group=new T.Group();
    root.add(group);
    const {rect}=panel(group,0,-5/px,.35,13/px,13/px,px);
    stamp(rect,rows,['#27142e',inks[i],'#fffbdc'],6,1);
    const shine=glow(texture,Number('0x'+inks[i].slice(1)),2,2,0,.05,.41,.8);
    group.add(shine);
    return {group,shine};
  });
  const sparks=Array.from({length:64},(_,i)=>{
    const flake=board(0,0,.51,1+i%3,1+i%2);
    flake.rect(0,0,3,3,['#af7661','#ffc266','#83555b','#653f50'][i%4]);
    return flake.mesh;
  });
  function slide(travel:number){
    const width=span-travel;
    for(const {mesh,side} of slabs){
      mesh.visible=width>0;
      if(!mesh.visible)continue;
      const map=mesh.material.map!;
      mesh.scale.x=map.repeat.x=width/span;
      map.offset.x=side<0 ? travel/span : 0;
      mesh.position.x=side*(span-width/2);
    }
  }
  let pan=0,shake=0,clock=0;
  function update(game:Game,time:number,shakeEnabled:boolean){
    clock=time;
    const e=game.expedition;
    const p=game.player.translation();
    pan=shake=0;
    scene.visible=!!e;
    if(e)for(const [i,stamp] of stamps.entries()){
      stamp.group.visible=Math.abs(p.x-275)<30 && Math.abs(p.y-stairs[i].y)<19;
      if(stamp.group.visible)stamp.light(e.answered.has(i) || !!game.keyDoor?.unlocked);
    }
    root.visible=!!e && Math.abs(p.x-center)<45 && Math.abs(p.y-floor)<28;
    if(!e || !root.visible)return;
    const {order,age,complete,begin,end,travel}=e.tomb;
    slide(travel);
    pan=order.length?smooth(age/.56)*(1-smooth((age-end+.66)/.66)):0;
    seal.material.opacity=complete ? 1.65*smooth((age-begin+.46)/.44)*(1-smooth((age-begin)/.65)) : 0;
    if(complete && shakeEnabled){
      shake=age<begin-.4 ? 0 : age<begin ? .065 :
        age<begin+3.6 ? .033 : .1*(1-smooth((age-begin-3.6)/.28));
    }
    for(const [i,{group,shine}] of gems.entries()){
      const slot=order.indexOf(i),t=slot<0?-1:age-.24-slot*.68;
      const id=tombRunes[i].id;
      const carried=e.relics.has(id),fitted=e.tomb.fitted.has(id);
      group.visible=fitted || (carried && (slot>=0 || Math.abs(p.x-center)<9 && p.y>=floor && p.y<floor+4)) ||
        (preview && !carried && i===2);
      if(!group.visible)continue;
      const flash=fitted && t>0 ? 1-smooth((t-.62)/.48) : 0;
      const k=fitted?1:smooth(t/.62);
      const x=carried?p.x-center+(i-1)*.52:plinth-center;
      const y=carried?p.y-floor+1.45+.2*(i%2):1.47;
      group.position.set(snapPixel(T.MathUtils.lerp(x,sockets[i]/px,k)),
        snapPixel(T.MathUtils.lerp(y+.1*Math.sin(clock*3+i),socketY/px,k)+1.2*Math.sin(k*Math.PI)),0);
      group.scale.setScalar(fitted?1.45+.4*flash:carried && t<0?1:1.55);
      shine.material.opacity=.55+.13*Math.cos(clock*4+i)+flash*.65;
    }
    for(const [i,s] of sparks.entries()){
      const dust=(age-begin+.35-i*.054);
      const index=order.length ? i%order.length : -1;
      const slot=order[index];
      const burst=age-.86-index*.68;
      s.visible=false;
      if(complete && dust>0 && dust<.8){
        s.visible=true;
        s.position.x=snapPixel((i%2?-1:1)*(Math.min(span-.2,travel+.17)+.18*Math.sin(i*17)-.45*dust));
        s.position.y=snapPixel(-.46-7*dust*dust);
      }else if(slot!==undefined && burst>=0 && burst<.46){
        s.visible=true;
        s.position.x=snapPixel(sockets[slot]/px+Math.cos(i*17)*burst*2.7);
        s.position.y=snapPixel(socketY/px+Math.sin(i*17)*burst*2.7-3*burst*burst);
      }
    }
  }
  return {root:scene,update,
    frame(game:Game,x:number,y:number,halfWidth:number){
      if(!game.expedition)return;
      const p=game.player.translation();
      const near=smooth((floor+8-p.y)/4)*smooth((p.y-floor+6)/4)*smooth((plinth+6-p.x)/4)*smooth((p.x-center+span+5)/4);
      const lead=T.MathUtils.clamp(p.x-center,-halfWidth*.39,halfWidth*.39);
      const aim=T.MathUtils.lerp(p.x-lead,T.MathUtils.clamp(center,p.x-halfWidth+1.2,p.x+halfWidth-1.2),pan);
      return {x:T.MathUtils.lerp(x,aim,near)+shake*Math.cos(clock*73),
        y:T.MathUtils.lerp(y,Math.min(p.y-.7,floor+.15)-.45*pan,near)+shake*Math.sin(clock*92)};
    }};
}
