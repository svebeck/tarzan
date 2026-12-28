import * as T from 'three';
import {pixelRig} from './forest-enemies.ts';
import {cottageCollapse} from './cottage-collapse.ts';
import {panel} from './woodland-art.ts';
import {collapseAt,ease,floorY,stomps,shaftX,morningShake} from './cottage.ts';

export function cottageArt(cottage:T.Texture,earth:T.DataTexture){
  const root=new T.Group();
  root.position.y=floorY;
  const house=new T.Mesh(new T.PlaneGeometry(6,5.25),new T.MeshBasicMaterial({map:cottage,alphaTest:.5}));
  house.position.set(142.25,2.55,-.58);
  root.add(house);
  // A recessed cellar wall reaches the bedrock one tile below the lawn.
  // Removing the grass exposes the wall without filling the player's dig.
  const base=panel(root,142.25,-1,-.69,5.5,1.05,22).rect;
  base(0,0,121,23,'#20162a');
  for(let row=0;row<3;row++){
    for(let x=1-(row%2)*10;x<121;x+=20){
      const y=1+row*7;
      base(x,y,19,6,'#482b38');
      base(x,y+5,18,1,'#755057');
      base(x+2,y+2,5,1,'#563743');
    }
  }
  base(0,21,121,2,'#96654b');

  // Iron shoes straddle the two open columns of the original ladder.
  const {rect}=panel(root,shaftX,0,-.52,4,3.5,22);
  for(const x of [10,68]){
    rect(x,0,10,69,'#221327');rect(x+1,1,7,67,'#68302a');
    rect(x+1,1,2,65,'#bf6334');rect(x+4,17,1,33,'#492126');
    for(const y of [0,48,60]){
      rect(x-1,y,12,7,'#21152b');rect(x,y+1,10,4,'#565068');
      rect(x,y+5,10,1,'#c39566');rect(x+4,y+2,2,2,'#ffd57b');
    }
    for(let i=0;i<16;i++){
      const left=x<40?18+i:65-i;
      rect(left,46+i,5,6,'#291729');rect(left+1,47+i,3,4,'#944628');
    }
  }
  rect(3,62,82,12,'#201220');rect(4,64,80,8,'#743126');rect(4,71,80,2,'#d78945');
  rect(5,69,32,1,'#a9532d');rect(53,66,29,1,'#4e2023');
  for(const x of [10,68]){
    rect(x,62,10,12,'#25192d');rect(x+1,63,8,10,'#665968');
    rect(x+4,67,2,3,'#21152b');rect(x+4,69,2,2,'#ffd893');
  }
  const cover=pixelRig();
  root.add(cover.group);
  cover.group.position.set(shaftX,0,1.3);
  const boards=Array.from({length:6},(_,i)=>{
    const side=i%2?1:-1;
    const mesh=cover.piece([
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
      'kyppppppppppppppppppppppppppppkk..',
      'kcccccccccccccccddddcccccdddccckk.',
      'kcdkkccccccddddcccccccccccccccccck',
      'kckhgkcccccdddddddccccccccccckkkk.',
      'kcdkkccccccccccccccccccccccccck...',
      'kdddddddddddddddddccccddddddddkk..',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.'
    ],0,0,i*.003,4,4);
    mesh.scale.x=-side;
    mesh.position.x=side*26/22;
    return {mesh,side,start:5+Math.floor(i/2)*8};
  });
  const flock=pixelRig();
  root.add(flock.group);
  const birds=Array.from({length:5},(_,i)=>{
    const body=flock.piece(['..kkk....','kkknyk...','.ksnkkk..','..kkk....'],0,0,-.12,4,2);
    const wing=flock.piece(['kk.......','.knkk....','..knskk..','....kkk..'],0,0,.01,6,4);
    body.add(wing);
    body.scale.x=i%2 ? -1 : 1;
    return body;
  });
  const collapse=cottageCollapse(root,earth);
  return {root,update(t:number|null){
    collapse(t);
    cover.group.visible=flock.group.visible=t!==null;
    if(t===null)return;
    for(const [i,bird] of birds.entries()){
      const a=Math.max(0,t-stomps[0]-.06-.1*i);
      bird.position.set(141+i*.59+bird.scale.x*a*(3.25+i*.42),
        5.18-Math.abs(2-i)*.37+a*(1.68+.21*i)+.24*Math.sin(a*5),-.12);
      bird.children[0].scale.y=!a ? .5 : Math.sin(a*27)>0 ? 1 : -1;
    }
    for(const [i,{mesh,start,side}] of boards.entries()){
      const a=Math.max(0,t-collapseAt-.054*i);
      mesh.position.x=side*(26-14*ease(a,0,.43))/22;
      mesh.position.y=start/22+.11*morningShake(t)+.16*Math.sin(a*14)-8*a*a;
      mesh.rotation.z=side*a*(3.25+.22*i);
      mesh.visible=a<.61;
    }
  }};
}
