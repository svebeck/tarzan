import * as T from 'three';
import type {Game} from './game.ts';
import {panel} from './woodland-art.ts';
import {glow} from './art.ts';
import {valve,portcullis,sluice} from './great-drain.ts';

// All moving pieces translate on the terrain pixel grid. The wheel spokes
// switch between two hand-drawn positions as the ratchet takes up the chain.
export function drainArt(texture:T.Texture){
  const root=new T.Group();
  const ink='#170f23',dark='#582c34',iron='#6e6684',silver='#dfd9cf',brass='#de7e32',gold='#ffd86d';
  function board(x:number,y:number,w:number,h:number,z=.72){
    return panel(root,x,y-z/7,z,w/22,h/22,22);
  }
  function wheel(x:number,y:number,z:number){
    return [false,true].map(diagonal=>{
      const {mesh,rect:r}=board(x,y-1,44,44,z);
      for(const [size,c] of [[21,ink],[18,brass],[16,gold],[14,dark],[12,ink]] as const){
        for(let v=-size;v<size;v++){
          const half=Math.floor(Math.sqrt(size*size-(v+.5)**2));
          r(22-half,22+v,half*2,1,c);
        }
      }
      for(const a of [-1,1]){
        for(const b of [-1,1])r(19+12*a,19+12*b,6,6,gold);
        if(diagonal){
          for(let j=-10;j<=10;j++){r(20+j,20+a*j,4,4,brass);r(21+j,22+a*j,2,1,gold);}
        }else {r(20,8,4,28,brass);r(8,20,28,4,brass);}
      }
      r(15,15,14,14,dark);r(17,17,10,10,gold);r(19,19,6,6,'#32c6c7');r(19,23,4,2,'#deffff');
      return mesh;
    });
  }
  function gate(x:number,y:number){
    const {mesh,rect:r}=board(x+.5,y,26,88,.78);
    r(0,0,26,88,ink);
    for(const i of [2,10,18]){
      r(i,1,6,85,iron);r(i,4,2,81,silver);
    }
    for(const v of [0,36,77]){
      r(0,v,26,11,dark);r(1,v+2,24,7,brass);r(1,v+8,24,2,gold);
      for(const i of [3,20])r(i,v+3,3,3,ink);
    }
    return mesh;
  }
  const main=gate(portcullis.x,portcullis.y),side=gate(sluice.x,sluice.y);
  const control=wheel(valve.x,valve.y+1.15,.42);
  const lamp=glow(texture,0x39fdff,4,4,valve.x,valve.y+1,.73,.6);
  root.add(lamp);
  const hoists=[wheel(82,40,.34),wheel(86.5,40,.81)];
  const float=board(79.5,22,92,22,.74);
  float.rect(0,0,92,22,ink);float.rect(1,3,90,17,dark);
  for(const v of [5,13]){
    float.rect(2,v,88,6,'#a95930');float.rect(2,v+5,88,1,'#ffb553');
  }
  for(const u of [3,18,66,81]){
    float.rect(u,1,8,21,ink);float.rect(u+1,2,6,19,iron);float.rect(u+3,14,3,4,gold);
  }
  const mast=board(81,23,12,374,.29);
  mast.rect(0,0,8,374,ink);mast.rect(1,0,5,374,brass);
  for(let i=0;i<374;i+=8)mast.rect(6,i,6,4,gold);
  const chain=board(84.25,39.8,100,10,.31);
  const links=board(86.5,34,10,132,.74);
  for(let i=0;i<132;i+=11){
    chain.rect(i,1,12,8,ink);chain.rect(i+1,3,9,4,silver);chain.rect(i+3,4,6,2,dark);
    links.rect(1,i,8,12,ink);links.rect(3,i+1,4,9,silver);links.rect(4,i+3,2,6,dark);
  }
  // Masonry outfall and the falling stream below the pipe lip.
  const spout=board(76.5,42.5,58,39,.33);
  for(let i=0;i<4;i++){
    spout.rect(i,7*i,58-i*2,8,ink);
    spout.rect(i+1,7*i+2,56-2*i,4,i===0?gold:brass);
  }
  const stream=board(76.5,22.5,42,440,.22);
  stream.rect(1,0,40,440,'#1b7daa');stream.rect(5,0,30,440,'#35bdd4');
  for(let i=0;i<110;i++)stream.rect((i*17)%39,i*4,2,9,i%3?'#7bfff3':'#e9ffff');
  const map=stream.mesh.material.map!;
  map.wrapT=T.RepeatWrapping;
  function update(game:Game){
    const city=game.expedition?.city,p=game.player.translation();
    root.visible=!!city && (city.busy || p.x<125 && p.y<90);
    if(!city || !root.visible)return;
    const {age,release,lift}=city;
    const snap=(n:number)=>Math.round(n*22)/22;
    const h=snap(city.float.y);
    control.forEach((m,i)=>m.visible=i===(Math.floor(Math.min(age,.75)*10)%2));
    lamp.visible=!city.started;
    for(const pair of hoists)pair.forEach((m,i)=>m.visible=i===(Math.floor(lift*32)%2));
    main.position.y=32+snap(4*lift);side.position.y=41+snap(4*release);
    links.mesh.scale.y=1-4*lift/6;links.mesh.position.y=37+2*lift;
    chain.mesh.position.x=84.25+(lift*8%.5);
    float.mesh.position.y=h-.5;
    mast.mesh.scale.y=(40-h)/17;mast.mesh.position.y=(40+h)/2;
    stream.mesh.visible=age>4.65 && age<10;
    stream.mesh.scale.y=(43-h)/20;stream.mesh.position.y=(42+h)/2;
    map.repeat.y=stream.mesh.scale.y;map.offset.y=Math.floor(age*24)/30;
  }
  return {root,update};
}
