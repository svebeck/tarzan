import {Group, type Texture} from 'three';
import {spritePart} from './pixel-sheet.ts';
import {glow} from './art.ts';
import {snapActor} from './render-scale.ts';
import {arrowPixels} from './castle-enemies.ts';
import type {Game} from './game.ts';

// The brass tips match the archers' bows. The arrow points along the grip's X axis.
export const bowPixels=[
  '..kk............','..kykk..........','..khcgk.........','..khkcgk........',
  '..kh.kcgk.......','..kh..kgk.......','..kh..kck.......','kkkh..kgk...hk..',
  'Rerk..kBk...lhk.','ccyyyyyyyyyyiiWk','Rerk..kBk...lhk.',
  'kkkh..kgk...hk..','..kh..kck.......','..kh..kgk.......','..kh.kcgk.......',
  '..khkcgk........','..khcgk.........','..kykk..........','..kk............'
];
const looseBow=[
  '..kk............','..kykk..........','..khcgk.........','..khkcgk........',
  '..kh.kcgk.......','..kh..kgk.......','..kh..kck.......','..kh..kgk.......',
  '..kh..kBk.......','..kh..kBk.......','..kh..kBk.......',
  '..kh..kgk.......','..kh..kck.......','..kh..kgk.......','..kh.kcgk.......',
  '..khkcgk........','..khcgk.........','..kykk..........','..kk............'
];
export const bombPixels=[
  '..........y...', '........gyWg..','.......kpky...','......kc......',
  '....kkggkk....','...kmgBBgmk...','..kMhhMmmmdk..','.kMWWMmmddNdk.',
  '.kMWhmmddNNdk.','kMMmmmdNNNNNdk','kmmdmdNNNNNNdk','kmdmdNNNNNNNdk',
  '.kddNNNNNNNdk.','.kdNNNNNNNdmk.','..kddNNNdmMk..','...kkddddkk...',
  '.....kkkk.....'
];
export const arrowBundle=[
  '....hk...hk..','...hWk..hWk..','..hhMk.hhMk..','...g....g....',
  '...c....c....','..kgkkkkgk...','..kyyyyyyk...','..kCBbbBck...',
  '..kCBbbBck...','..kBbbbBck...','..kggggggk...','..kkkkkkkk...'
];
export const weaponIcons={bow:bowPixels,bombs:bombPixels};
export function rangedArt(texture:Texture){
  const group=new Group();
  const bow=new Group();
  const drawn=spritePart([bowPixels,16,19,7,9]),loose=spritePart([looseBow,16,19,7,9]);
  bow.add(drawn,loose);
  const bomb=spritePart([bombPixels,14,17,6,14]);
  function create(){
    const arrow=spritePart([arrowPixels,18,5,9,2]);
    const ball=spritePart([bombPixels,14,17,7,10]);
    const flash=glow(texture,0xff7822,1,1,0,0,1.48,0);
    group.add(arrow,ball,flash);
    return {arrow,ball,flash};
  }
  const pool:ReturnType<typeof create>[]=[];
  return {group,bow,bomb,update(game:Game){
    drawn.visible=!!game.ammo.bow && !game.reloading;
    loose.visible=!drawn.visible;
    while(pool.length<Math.max(game.missiles.length,game.blasts.length))pool.push(create());
    pool.forEach(({arrow,ball,flash},i)=>{
      const m=game.missiles[i],blast=game.blasts[i];
      arrow.visible=m?.kind==='bow';
      ball.visible=m?.kind==='bombs';
      if(m){
        const mesh=arrow.visible ? arrow : ball;
        mesh.position.set(m.x,m.y,1.44);
        snapActor(mesh);
        if(arrow.visible)arrow.rotation.z=Math.atan2(m.vy,m.vx);
        else ball.material.color.setScalar(m.remaining<.48 && Math.floor(m.remaining*16)%2 ? 3 : 1);
      }
      flash.visible=!!blast;
      if(blast){
        const t=blast.age/.35;
        flash.position.set(blast.x,blast.y,1.48);
        flash.scale.setScalar(2+5*Math.sqrt(t));
        flash.material.opacity=1-t;
      }
    });
  }};
}
