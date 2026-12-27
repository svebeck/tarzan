import * as T from 'three';
import type {Game} from './game.ts';
import type {LightField} from './light-field.ts';
import {spriteMap} from './pixel-sheet.ts';
import {ART_PIXELS} from './render-scale.ts';
import {handTorchRadius,fixtureRadius} from './wall-torches.ts';

const bracket=[
  '..kggggggk..','..khMMMmmk..','...kkBBkk...','....kcbk....',
  '...kkcbkk...','..kmhcbmmk..','..kMmcbbmk..','..kmkkkmmk..',
  '..kkBhhBkk..','...kkkkkk...'
];
const flames=[
  ['......r.....','.....rO.....','.....rY.....','...r.OYO.r..',
   '...OYYYOrO..','..rYYwYYOr..','..OYwwwYYO..','..rYwwwYYr..','...rYYYOr...'],
  ['............','....r.......','....Or..r...','...rYO.rO...',
   '..rOYYOOY...','..OYYwYYOr..','..rYwwwYYO..','..OYwwwYOr..','...rYYOOr...'],
  ['.......r....','......Or....','...r.OY.....','...OOYO.....',
   '...YwYYOr...','..OYYwYYO...','..rYwwwYYr..','..rYYwwYYO..','...rOYYOr...']
];
export const torchIcon=[...flames[0],...bracket];

export function torchArt(){
  const root=new T.Group();
  const geometry=new T.PlaneGeometry(12/ART_PIXELS,19/ART_PIXELS);
  const frames=flames.map(rows=>new T.MeshBasicMaterial({map:spriteMap([...rows,...bracket]),alphaTest:.5}));
  const sprites:T.Mesh[]=[];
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
      if(!sprites[used]){
        const mesh=new T.Mesh(geometry,frames[0]);
        sprites.push(mesh);
        root.add(mesh);
      }
      const mesh=sprites[used++];
      mesh.visible=true;
      mesh.material=frames[Math.floor(time*9+x)%frames.length];
      mesh.position.set(x,y-5.5/ART_PIXELS,-.14);
    }
    for(const torch of game.torches.fixtures(game))draw(torch.x,torch.y,fixtureRadius);
    for(const torch of game.torches.placed)draw(torch.x,torch.y+offset,handTorchRadius);
    for(let i=used;i<sprites.length;i++)sprites[i].visible=false;
  }};
}
