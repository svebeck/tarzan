import * as T from 'three';
import { glow } from './art.ts';
import { pixels,spritePart } from './pixel-sheet.ts';
import { snapActor } from './render-scale.ts';
import type { LifeDrop } from './combat-rewards.ts';

const heart=[
  '..kkk...kkk..',
  '.kpppk.kprrk.',
  'kpWWrrkrrrrRk',
  'kwWerrrrrrrRk',
  'kerrrrrrrrRRk',
  '.krrrrrrrRRk.',
  '..krrrrrRRk..',
  '...krrrRRk...',
  '....krRRk....',
  '.....kRk.....',
  '......k......'
];
const star=['..w..','..w..','wwWww','..w..','..w..'];

export function lifeDropArt(texture:T.Texture){
  const group=new T.Group();
  function create(){
    const root=new T.Group();
    const aura=glow(texture,0xff2647,1.9,1.9,0,0,-.05,.78);
    const icon=spritePart([heart,13,11,6,5]);
    const glint=spritePart([star,5,5,2,2]);
    root.add(aura,icon,glint);
    group.add(root);
    return {root,aura,glint};
  }
  const pool:ReturnType<typeof create>[]=[];
  return {group,icon:pixels(heart),update(drops:LifeDrop[]){
    while(pool.length<drops.length)pool.push(create());
    for(let i=0;i<pool.length;i++){
      const d=drops[i],{root,aura,glint}=pool[i];
      root.visible=!!d;
      if(!d)continue;
      const pulse=Math.sin(d.age*6);
      root.position.set(d.x,d.y+(d.bounced ? .13+.07*pulse : 0),1.42);
      snapActor(root);
      aura.material.opacity=.72+.17*pulse;
      const phase=d.age%1.1;
      glint.visible=phase<.26;
      glint.position.set(Math.floor(d.age/1.1)%2 ? -.28:.28,.14+phase*.6,.03);
      root.scale.setScalar(Math.min(1,(12-d.age)*2));
    }
  }};
}
