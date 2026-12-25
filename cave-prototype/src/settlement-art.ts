import * as T from 'three';
import {panel} from './woodland-art.ts';
import {depth} from './world-depth.ts';
import {glow} from './art.ts';

type Plot=ReturnType<typeof panel>['rect'];
const ink='#160f20',wood='#63352c',shade='#392131',edge='#ae6441',gold='#e69b4d';

function cottage(r:Plot,ruined:boolean){
  // Timber frame and split clapboards. An empty upstairs gable overlooks
  // a boarded-up door and a shutter still hanging from its lower hinge.
  r(10,0,76,45,ink);
  for(let i=0;i<8;i++){
    const y=2+i*5;
    r(12,y,72,4,i%3 ? '#512932' : '#67362e');
    r(12,y+3,72,1,'#804735');
    r(16+i*19%45,y+1,9,1,shade);
  }
  for(const x of [12,35,57,79]){
    r(x,0,6,42,ink);r(x+1,0,3,41,wood);r(x+1,4,1,34,edge);
    for(const y of [2,32,36]){r(x,y,6,3,ink);r(x+1,y+1,4,1,'#bb7951');}
  }
  for(const x of [20,62]){
    r(x-1,12,16,19,ink);r(x-2,10,18,3,shade);r(x-1,12,16,1,edge);
    if(!ruined || x===20){
      r(x+1,14,12,15,'#af4430');r(x+1,14,12,9,'#fe8c3d');r(x+2,14,10,4,'#ffcb64');
      r(x+6,14,2,16,shade);r(x,21,14,2,shade);
    }
    if(x===62 || ruined)for(let i=0;i<14;i++){
      r(x+i,14+Math.floor(i*.38),1,4,ink);r(x+i,15+Math.floor(i*.38),1,2,edge);
    }
  }
  r(41,0,16,28,ink);r(42,27,13,2,ink);r(44,29,9,2,ink);
  for(let i=0;i<18;i++){
    const y=7+Math.floor(i*.4);
    r(40+i,y,1,5,ink);r(40+i,y+1,1,3,wood);r(40+i,y+3,1,1,edge);
  }
  r(62,46,12,26,ink);r(64,46,8,24,'#764037');
  for(const y of [56,62,68]){r(64,y,9,1,shade);r(64,y+1,4,1,edge);}
  r(60,69,16,5,ink);r(61,72,14,2,'#ac6542');
  for(let i=0;i<35;i++){
    const left=2+Math.floor(i*1.28),right=94-Math.floor(i*1.28);
    r(left,37+i,right-left,1,ink);
    if(i>2 && i<32)r(left+4,37+i,right-left-8,1,'#452435');
  }
  for(const side of [-1,1])for(let i=0;i<46;i++){
    if(ruined && side>0 && i>=22 && i<32)continue;
    const x=48+side*i,y=70-Math.floor(i*.76);
    r(x,y-3,1,9,ink);r(x,y,1,4,'#22605a');r(x,y+3,1,1,'#70a56d');
    r(x,y-2,1,2,wood);
    if(i%8===1)r(x,y,1,4,'#13323a');
    if(i>30 && i%4!==1)r(x,y-4-i%7,1,i%7+1,i%2?'#395f3e':'#758351');
  }
  for(let i=-9;i<=9;i++){
    const a=Math.round(Math.sqrt(81-i*i));
    r(48+i,49-a,1,a*2+1,ink);
    if(a>2)r(48+i,51-a,1,a*2-3,ruined?'#184140':'#d86739');
  }
  r(47,41,3,17,ink);r(40,48,17,2,ink);
}

function bell(r:Plot){
  for(const x of [4,55]){
    r(x,0,5,55,ink);r(x+1,0,3,54,'#265159');r(x+1,0,1,53,'#508080');
    r(x-2,48,9,6,ink);r(x-2,52,9,1,'#6b9282');
  }
  r(1,54,62,5,ink);r(2,56,60,2,'#397073');r(3,58,51,1,'#8baa88');
  r(28,37,8,18,ink);r(30,40,4,14,'#754435');
  r(29,9,6,9,ink);r(28,8,8,5,ink);r(30,10,4,3,gold);
  for(let i=0;i<29;i++){
    const a=i<4?18:i<24?10+Math.round(6*(1-i/24)**4):10-(i-23);
    r(32-a,14+i,a*2,1,ink);
    r(34-a,14+i,a*2-4,1,'#754236');
    r(35-a,14+i,a-3,1,'#b76737');r(36-a,14+i,2,1,gold);
    if([2,6,19,22].includes(i))r(33-a,14+i,a*2-2,1,'#ffd77d');
    if(i<15)r(34+Math.floor(Math.abs(5-i%9)*.8),14+i,2,1,ink);
  }
}

function kiln(r:Plot){
  // A glassblower's annealing oven, cooling to violet at its broken crown.
  r(24,33,26,36,ink);
  for(let row=0;row<5;row++){
    r(26,39+row*6,22,5,'#563147');r(26,43+row*6,11,1,'#a75253');
    r(row%2?34:41,39+row*6,1,5,ink);
  }
  r(21,66,33,5,ink);r(22,69,31,2,edge);
  for(let i=0;i<66;i++){
    const x=i-32,y=19+Math.round(Math.sqrt(33*33-x*x));
    r(i+3,0,1,y,ink);
    if(i<3 || i>62)continue;
    for(let j=2;j<y-2;j++){
      if(j%6===0 || (i+Math.floor(j/6)*6)%13===0)continue;
      r(i+3,j,1,1,j%6===5?'#945265':'#57324c');
    }
    if(Math.abs(x)<20){
      const a=12+Math.round(Math.sqrt(400-x*x));
      r(i+3,0,1,a,ink);
      r(i+3,a,1,3,edge);
      r(i+3,0,1,Math.floor((a-5)*.51),'#68213e');
      r(i+3,0,1,4+(i*7)%4,'#da493a');
    }
  }
  for(const x of [22,29,36,43,50])r(x,0,2,20,ink);
  r(3,2,66,4,ink);r(4,5,64,1,gold);
}

export function settlementArt(root:T.Group,light:T.Texture){
  const anchors:{mesh:T.Mesh;x:number;y:number}[]=[];
  function mount(x:number,y:number,w:number,h:number,paint:(r:Plot)=>void){
    const {mesh,rect}=panel(root,x,y-depth,-1.1,w,h,16);
    paint(rect);
    anchors.push({mesh,x:Math.floor(x),y});
    return mesh;
  }
  for(const [x,y] of [[118.5,66],[130,73],[144.5,69],[130,51]]){
    const house=mount(x,y,6,5,r=>cottage(r,y===66 || y===51));
    if(y===66)house.scale.x=-1;
    house.add(glow(light,0xff943f,3,2,-1.32,-1.25,.04,.43));
  }
  mount(29,10,4,4,bell);
  mount(39,72,4,4,bell);
  mount(479,17,4.5,4.5,kiln).add(glow(light,0xff5030,4,3,0,-1.55,.04,.56));
  return (solid:Uint8Array,width:number)=>{
    for(const {mesh,x,y} of anchors)mesh.visible=!!solid[x+(y-1)*width] && !solid[x+y*width];
  };
}
