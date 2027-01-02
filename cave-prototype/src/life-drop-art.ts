import * as T from 'three';
import {arrowBundle,bombPixels} from './ranged-art.ts';
import {torchIcon} from './torch-art.ts';
import { glow } from './art.ts';
import { pixels,spritePart } from './pixel-sheet.ts';
import { snapActor } from './render-scale.ts';
import type { CombatDrop } from './combat-rewards.ts';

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
    const arrows=spritePart([arrowBundle,13,12,6,6]);
    const bomb=spritePart([bombPixels,14,17,7,10]);
    const torch=spritePart([torchIcon,12,19,6,9]);
    const glint=spritePart([star,5,5,2,2]);
    root.add(aura,icon,arrows,bomb,torch,glint);
    group.add(root);
    return {root,aura,glint,icon,arrows,bomb,torch};
  }
  const pool:ReturnType<typeof create>[]=[];
  // Share the full-heart sprite without giving the hidden reward a drop lifetime.
  const bonus:CombatDrop={x:0,y:0,age:0,vy:0,bounced:true,full:true};
  return {group,icon:pixels(heart),update(drops:CombatDrop[],secret:{x:number;y:number}|undefined,time:number){
    if(secret){
      bonus.x=secret.x;
      bonus.y=secret.y-.48;
      bonus.age=time;
    }
    while(pool.length<drops.length+(secret ? 1 : 0))pool.push(create());
    for(let i=0;i<pool.length;i++){
      const d=secret && i===drops.length ? bonus : drops[i];
      const {root,aura,glint,icon,arrows,bomb,torch}=pool[i];
      root.visible=!!d;
      if(!d)continue;
      icon.visible=!d.ammo && !d.torch;
      torch.visible=!!d.torch;
      arrows.visible=d.ammo==='bow';
      bomb.visible=d.ammo==='bombs';
      aura.material.color.set(d.torch ? 0xff8527 : d.ammo ? 0xffbb39 : 0xff2647);
      const pulse=Math.sin(d.age*6);
      root.position.set(d.x,d.y+(d.bounced ? (d.full ? .48 : .13)+.07*pulse : 0),1.42);
      snapActor(root);
      aura.material.opacity=.72+.17*pulse;
      const phase=d.age%1.1;
      glint.visible=phase<.26;
      glint.position.set(Math.floor(d.age/1.1)%2 ? -.28:.28,.14+phase*.6,.03);
      root.scale.setScalar((d.full ? 1.45 : 1)*(d===bonus ? 1 : Math.min(1,(12-d.age)*2)));
    }
  }};
}
