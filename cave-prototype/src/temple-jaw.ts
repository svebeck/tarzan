import type {Group} from 'three';
import {ROCK_FRONT} from './art.ts';
import {ART_PIXELS,snapPixel} from './render-scale.ts';
import {jawGap,jawPhase} from './river-trial.ts';
import {panel} from './woodland-art.ts';

type Brush=ReturnType<typeof panel>['rect'];
const black='#100f1c',shade='#172132',deep='#20363d',stone='#385752',jade='#61806a',edge='#99ad79';
const tarnish='#61372d',brass='#b96c32',gold='#ffc459',light='#fff9b6';

// Carve the two sides from the same blocks. All dimensions below are art pixels.
function mirror(r:Brush,width:number):Brush {
  return (x,y,w,h,c)=>{r(x,y,w,h,c);r(width-x-w,y,w,h,c);};
}
function block(r:Brush,x:number,y:number,w:number,h:number){
  r(x,y+1,w,h-2,black);r(x+1,y,w-2,h,black);
  r(x+1,y+2,w-2,h-4,deep);r(x+2,y+1,w-4,h-2,shade);
  r(x+2,y+3,w-4,h-5,stone);r(x+2,y+h-3,w-4,2,jade);
  r(x+1,y+3,1,h-6,jade);r(x+3,y+h-2,Math.floor(w*.4),1,edge);
}

function lintel(r:Brush,eye:Brush){
  const pair=mirror(r,104);
  // A dark socket and two chipped stone shoulders nested in the cliff.
  r(4,0,96,12,black);
  r(5,2,94,5,shade);
  pair(1,3,14,16,black);pair(4,6,13,16,deep);
  block(pair,0,1,13,12);block(pair,3,12,19,12);
  block(pair,12,4,19,13);block(pair,17,16,17,11);
  pair(6,5,3,5,black);pair(7,6,1,3,brass);
  pair(13,17,7,2,shade);pair(17,18,3,3,shade);
  pair(17,8,10,2,tarnish);pair(18,9,8,1,gold);
  // Recessed sockets, stepped brow ridges and a blunt, split snout.
  pair(25,11,27,17,black);pair(29,6,23,26,black);
  pair(32,3,20,7,black);pair(36,1,16,7,black);
  pair(27,13,25,11,deep);pair(31,8,21,5,stone);
  pair(33,6,19,3,jade);pair(36,4,16,3,deep);
  for(let k=0;k<6;k++){
    pair(29+k*3,16-k,5,7,black);
    pair(28+k*3,21-k,5,6,stone);
    pair(29+k*3,25-k,4,2,jade);
    pair(30+k*3,26-k,3,1,edge);
    pair(30+k*3,21-k,4,1,shade);
  }
  pair(31,11,6,3,shade);pair(33,12,5,2,deep);
  pair(35,10,4,2,edge);pair(38,9,4,2,jade);
  const gleam=mirror(eye,104);
  for(let j=0;j<4;j++){
    gleam(32+j*3,16-j,4,4,brass);
    gleam(33+j*3,17-j,3,2,gold);
  }
  gleam(36,15,4,3,light);gleam(37,14,1,4,black);
  pair(45,5,7,12,black);pair(42,4,10,6,shade);
  pair(43,6,9,4,stone);pair(47,9,5,10,jade);
  pair(46,8,6,3,edge);pair(45,6,4,2,black);
  pair(46,5,2,2,black);pair(49,12,3,5,stone);
  block(r,42,19,20,15);
  for(let j=-5;j<=5;j++){
    const d=5-Math.abs(j);
    r(51-d,26+j,2+d*2,1,tarnish);
    if(d)r(52-d,26+j,2*d,1,j>0?gold:brass);
  }
  r(51,25,2,4,light);
  // Moss catches in the joints rather than following the moving teeth.
  for(const [x,y,w] of [[3,21,14],[12,22,10],[18,25,12],[30,30,9],[64,29,11],[79,24,10],[85,21,16],[94,11,8]]){
    r(x,y-2,w,4,'#17352b');r(x+2,y,w-3,3,'#46732f');r(x+2,y+2,4,1,'#93b532');
    for(let i=1;i<w-1;i+=4){
      const h=3+(x+i*7)%7;
      r(x+i,y-h,2,h+1,'#17352b');r(x+i,y-h+2,1,h-2,'#59863a');
    }
  }
}

function crusher(r:Brush){
  const pair=mirror(r,84);
  // Stone piston with iron runners and a worn bronze spine.
  r(5,31,74,86,black);
  for(let j=32;j<110;j+=14){
    block(pair,13,j,24,14);
    pair(15,j+3,4,9,deep);pair(20,j+4,2,7,deep);
    pair(28,j+8,4,1,jade);pair(31,j+6,3,2,deep);
    // Stagger the worn edges so the courses stay distinct while sliding.
    const chip=18+(j*3)%13;
    r(chip,j+11,4,2,stone);r(chip+3,j+9,3,2,deep);
    r(84-chip,j+6,2,1,jade);r(81-chip,j+5,3,1,deep);
    pair(7,j,5,13,shade);pair(8,j+1,2,11,stone);
    pair(7,j+9,5,2,tarnish);pair(8,j+10,3,1,brass);
  }
  pair(38,33,3,84,tarnish);pair(39,33,1,84,brass);
  // Long outer fangs and shorter triangular teeth have separate lit facets.
  for(const [center,length,radius] of [[6,17,6],[17,11,5],[27,14,6],[37,10,5]]){
    for(let j=0;j<length;j++){
      const w=Math.floor(j*radius/length);
      const x=center+Math.floor((length-j)*.12),y=17-length+j;
      pair(x-w,y,w*2+1,1,black);
      if(w>0)pair(x-w+1,y,w*2-1,1,'#a35935');
      if(w>0)pair(x-w+1,y,w,1,j>length-4?'#d18443':'#ffce70');
      if(w>1 && j<length-3)pair(x-w+1,y,1,1,'#fffada');
    }
  }
  block(r,0,16,84,18);
  pair(3,18,39,3,black);pair(4,19,38,1,brass);
  for(const x of [3,15,27]){
    pair(x,22,10,8,deep);pair(x+1,23,8,6,shade);
    pair(x+2,26,6,2,jade);pair(x+2,24,2,2,jade);
    pair(x+5,23,2,2,stone);
  }
  block(r,35,17,14,18);
  r(39,21,6,10,tarnish);r(40,23,4,7,brass);r(40,29,4,1,gold);
}

export function templeJaw(root:Group,x:number,index:number){
  const sheet=(w:number,h:number,z:number,y:number)=>panel(root,x,y,z,w/ART_PIXELS,h/ART_PIXELS,ART_PIXELS);
  // Match the chipped stone lip below the collision surface.
  const mouth=31-13/ART_PIXELS;
  const rim=sheet(104,36,ROCK_FRONT+.05,mouth);
  const eyes=sheet(104,36,ROCK_FRONT+.06,mouth);
  lintel(rim.rect,eyes.rect);
  // The actual ceiling masks the plunger. Only the rim and eyes sit in front.
  const jaw=sheet(84,118,ROCK_FRONT-.16,26);
  crusher(jaw.rect);
  const closed=jaw.mesh.position.y;
  return (time:number)=>{
    const phase=jawPhase(time,index);
    jaw.mesh.position.y=closed+snapPixel(jawGap(time,index));
    // The eyes warm up half a second before the first downward movement.
    const warning=Math.min(1,Math.max(0,(phase-1.08)/.42));
    eyes.mesh.material.color.setScalar(phase<1.65 ? .22+2.4*warning : phase<2.1 ? 1.25 : .42);
  };
}
