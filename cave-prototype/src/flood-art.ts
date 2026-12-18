import * as T from 'three';
import {panel} from './woodland-art.ts';
import {glow} from './art.ts';
import {valve,type Flood} from './flood.ts';

const ink='#201021',iron='#483046',bronze='#a54d24',brass='#ffa932',light='#fff9ab';

export function furnaceArt(root:T.Group,texture:T.Texture,flood:Flood) {
  // Mark the turning landings from both directions, including at low light.
  for(const [x,y,dir] of [[35.9,28,1],[13,41,-1],[40,51.3,1]]) {
    const {rect:r}=panel(root,x,y,-.23,1.3,1.3,16);
    r(1,1,18,18,ink);r(2,2,16,16,bronze);r(3,3,14,14,iron);
    for(let i=0;i<6;i++)r(9-i,13-i,3+2*i,2,light);
    r(8,5,5,6,brass);
    r(dir>0?1:17,1,3,3,brass);
  }

  // Brass outlet, chain tackle and riveted side rails on the cistern.
  const gate=panel(root,45.5,52,.91,5,1,16);
  const bar=gate.rect;
  bar(0,0,80,16,ink);bar(0,2,80,12,iron);
  for(const y of [2,12])bar(0,y,80,2,bronze);
  for(let i=0;i<80;i+=10){
    bar(i+2,1,6,14,bronze);bar(i+3,4,3,10,brass);bar(i+3,9,3,3,light);
  }
  const rack=panel(root,45.5,52.95,.96,7,5.1,16);
  const r=rack.rect;
  for(const x of [3,101]) {
    r(x,0,8,82,ink);r(x+1,0,6,82,iron);
    for(let j=0;j<82;j+=10){r(x,j,8,3,bronze);r(x+2,j+1,4,1,brass);}
  }
  const stand=panel(root,valve.x,valve.y,-.32,2.4,2,16);
  stand.rect(11,0,16,18,ink);stand.rect(14,0,10,18,iron);
  stand.rect(6,0,26,4,bronze);stand.rect(6,3,26,2,brass);
  const wheel=panel(root,valve.x,valve.y-.18,-.15,2.5,2.5,16);
  for(let i=0;i<40;i++)for(let j=0;j<40;j++) {
    const u=i-19.5,v=j-19.5,d=Math.hypot(u,v);
    const spoke=Math.abs(Math.sin(Math.atan2(v,u)*4))*d;
    if(d>19 || d<12 && d>7 && spoke>6)continue;
    const c=d>18 || d<13 && d>12 || d<8 && d>6 ? ink :
      d<5 ? '#51ebff' : d<7 || spoke<3 && d<12 || d>16 ? bronze : v>5?light:brass;
    wheel.rect(i,j,1,1,c);
  }
  const halo=glow(texture,0xffb324,4,4,valve.x,valve.y+1,-.18,.65);
  root.add(halo);
  const deck=panel(root,45.5,48,.94,5,1,16);
  deck.rect(0,0,80,16,ink);
  for(let i=0;i<80;i+=8){
    deck.rect(i,2,7,13,iron);deck.rect(i,12,7,3,bronze);
    deck.rect(i,14,7,1,brass);deck.rect(i+2,6,2,2,light);
  }
  let opened:number|undefined;
  return (time:number,hasKey:boolean)=>{
    if(!flood.released)opened=undefined;
    else opened??=time;
    const fraction=opened===undefined?0:Math.min(1,(time-opened)*2.8);
    wheel.mesh.rotation.z=-Math.round(fraction*15)*Math.PI/8;
    halo.visible=hasKey && !flood.released;
    halo.material.opacity=.6+.24*Math.sin(time*6);
    gate.mesh.scale.x=1-fraction;
    gate.mesh.position.x=45.5+2.5*fraction;
    deck.mesh.visible=flood.stopped;
  };
}
