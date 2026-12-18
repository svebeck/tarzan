import * as T from 'three';
import {pixelSheet,spriteInk} from './pixel-sheet.ts';
import {CAVE_TROLL_SCALE} from './patrol-monster.ts';

const fighter={
  head:[28,454,362,338,22,20,10,11],
  vest:[444,441,365,373,28,24,14,12],
  arm:[933,439,199,375,11,18,5.5,5],
  boot:[107,876,241,355,12,16,5,3],
  club:[528,851,197,387,15,32,7.5,26],
} as const;
const parts={
  hat:[28,17,374,387,34,34,19,21],
  looseHat:[28,17,374,387,34,34,19,21],
  bare:[28,17,374,387,34,34,19,21],
  robe:[448,18,355,382,33,38,15,38],
  cape:[867,17,361,387,32,34,29,3],
  // Split the finial from the shaft so the crystal keeps its proportions.
  gem:[978,851,134,155,17,19,8.5,7],
  staff:[1014,998,60,242,6,42,3,17],
  raidHead:[28,454,362,338,18,17,8,10],
  raidVest:[444,441,365,373,19,18,9.5,9],
  raidArm:[933,439,199,375,8,15,4,3.5],
  raidBoot:[107,876,241,355,10,15,4,2.7],
  raidClub:[528,851,197,387,11,24,5.5,19],
  ...fighter,
  iceHead:fighter.head,iceVest:fighter.vest,iceArm:fighter.arm,iceBoot:fighter.boot,iceClub:fighter.club
} as const;
type Part=keyof typeof parts;

function raiderSheet(){
  const keys='kvdNuUmMhwWbBcsgyrReJjfF';
  const ink=spriteInk(keys,1.31,-5);
  const frost=spriteInk(keys,1.31,-5,{J:'N',j:'t',f:'a',F:'l',v:'N'});
  const fur=spriteInk(keys,1.31,-5,{s:'h',c:'M',g:'h',y:'W',B:'i',b:'N',v:'N'});
  // Split the original head along the sloping brim for the Sphinx sneeze.
  const cropped=(hat:boolean)=>(image:ImageData)=>{
    ink(image);
    for(let y=1;y<=34;y++)for(let x=1;x<=34;x++){
      const brim=Math.max(16,24-Math.floor(x*.4),x>26?17:0);
      if((y<=brim)!==hat)image.data[4*(x+y*image.width)+3]=0;
    }
  };
  return pixelSheet(new URL('./assets/emberdeep/raiders.png',import.meta.url).href,parts,
    name=>name.startsWith('raid')?1.64:name in fighter?CAVE_TROLL_SCALE:1,
    name=>name==='looseHat'?cropped(true):name==='bare'?cropped(false):
      name==='iceVest'?fur:name==='iceHead'||name==='iceArm'?frost:ink);
}

let atlas:ReturnType<typeof raiderSheet>|undefined;
export function loadRaiders(){
  return (atlas??=raiderSheet()).ready;
}

export function raiderPart(parent:T.Group,name:Part,x:number,y:number,z:number){
  const mesh=(atlas??=raiderSheet()).part(name);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

export function raidTroll(index:number){
  const group=new T.Group(),head=new T.Group();
  head.position.set(.13,1.22,.13);
  group.add(head);
  raiderPart(head,'raidHead',0,0,0);
  const vest=raiderPart(group,'raidVest',-.04,.75,.03);
  vest.material.color.setHex([0xffffff,0xdfd5ff,0xffca8a][index]);
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const arm=new T.Group(),leg=new T.Group();
    arm.position.set(-side*.28,.95,side*.18);
    leg.position.set(side*.19,.56,side*.02);
    raiderPart(arm,'raidArm',0,0,0);
    raiderPart(leg,'raidBoot',0,0,0);
    group.add(arm,leg);
    arms.push(arm);legs.push(leg);
  }
  if(index===2)raiderPart(arms[1],'raidClub',0,-.43,-.02).rotation.z=1.04;
  return {group,head,arms,legs,knees:[]};
}
