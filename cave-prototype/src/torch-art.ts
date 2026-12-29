import * as T from 'three';
import type {Game} from './game.ts';
import type {LightField} from './light-field.ts';
import {spritePart} from './pixel-sheet.ts';
import {flameSprite,flicker} from './fire-art.ts';
import {glow} from './art.ts';
import {ART_PIXELS} from './render-scale.ts';
import {handTorchRadius,fixtureRadius} from './wall-torches.ts';

const bracket=[
  '..kggggggk..','..khMMMmmk..','...kkBBkk...','....kcbk....',
  '...kkcbkk...','..kmhcbmmk..','..kMmcbbmk..','..kmkkkmmk..',
  '..kkBhhBkk..','...kkkkkk...'
];
export const torchIcon=[
  '......r.....','.....rO.....','.....rY.....','...r.OYO.r..',
  '...OYYYOrO..','..rYYwYYOr..','..OYwwwYYO..','..rYwwwYYr..','...rYYYOr...',
  ...bracket
];

export function torchArt(texture:T.Texture){
  const root=new T.Group();
  function create(){
    const base=spritePart([bracket,12,10,6,0]);
    const fire=flameSprite('torch');
    const light=glow(texture,0xff6821,1.8,1.65,0,.13,-.01,.5);
    fire.mesh.position.set(0,-1/ART_PIXELS,.01);
    base.add(fire.mesh,light);
    root.add(base);
    return {base,fire,light};
  }
  const sprites:ReturnType<typeof create>[]=[];
  return {root,update(game:Game,field:LightField,cx:number,cy:number,hw:number,hh:number,time:number){
    root.visible=!!(game.expedition || game.goldshaft);
    if(!root.visible)return;
    const cave=game.cave,offset=game.goldshaft?.offset ?? 0;
    let used=0;
    function draw(x:number,y:number,radius:number){
      if(Math.abs(x-cx)>hw+7 || Math.abs(y-cy)>hh+7 || y<0 || y>=cave.height)return;
      const i=Math.floor(x)+Math.floor(y)*cave.width;
      if(cave.solid[i] || cave.water[i]>.1 || cave.lava[i]>.1)return;
      field.fire(x,y,radius);
      if(Math.abs(x-cx)>hw+1 || Math.abs(y-cy)>hh+1)return;
      const {base,fire,light}=sprites[used] ??= create();
      used++;
      base.visible=true;
      base.position.set(x,y,-.14);
      const seed=x+y*.37;
      fire.update(time,seed);
      light.material.opacity=.58*flicker(time,seed);
    }
    for(const torch of game.torches.fixtures(game))draw(torch.x,torch.y,fixtureRadius);
    for(const torch of game.torches.placed)draw(torch.x,torch.y+offset,handTorchRadius);
    for(let i=used;i<sprites.length;i++)sprites[i].base.visible=false;
  }};
}
