import * as T from 'three';
import {glow} from './art.ts';
import {spritePart} from './pixel-sheet.ts';
import type {Powder} from './powder.ts';

const keg=[
  '...........kkk....',
  '..........kEppk...',
  '.........kEk.kbk..',
  '...kkkkkkbbkkkk...',
  '..kMMhhMMMMmmmdk..',
  '..khmmMMmmmmdddk..',
  '..kveeerRerrRRvk..',
  '.kveOerkKKkrrRvvk.',
  '.kreerKwwwwKrrRvk.',
  '.kreerKwwwwKrRRvk.',
  '.krerKwkkwkkKRvvk.',
  '.krerKpkkpkkKRvvk.',
  '.krerRKppppKRRvvk.',
  '.krerRKpKpKKRRvvk.',
  '.krRerrKKKKrrRvvk.',
  '.kvRrRrRrrRRRRvvk.',
  '..kMMhhMMMMmmmdk..',
  '..khmmMMmmmmdddk..',
  '..kdkdvddvddvkvk..',
  '..kRrerRrrRRRvvk..',
  '...kRRvRRvRRvvk...',
  '....kkkkkkkkkk....'
];
const vein=[
  '.............kk...',
  '............kek...',
  '.....kk....kpgk...',
  '.....krk..kyeRk...',
  '.....kgrkkpgrvk...',
  '.....kOgRkyeRk..kk',
  '.kk..krerkOrvk.kek',
  '.kek.krRkgrRkkkgrk',
  '.kgrkkRrkyerkpgrk.',
  '..kOrkRkgOrRkerRk.',
  '..kerRkgyrRkrrvk..',
  '...kRRkgervkRvk...',
  '...vkRkrrRkvvk....',
  '....vkvRvvkkk..ek.',
  '..r...vkkk........',
  '.....v....v.......'
];
const spark=['...y...','.g.w...','..ywy..','ywwwygg','..wy...','.g.y.g.','...g...'];

export function powderView(texture:T.Texture){
  const root=new T.Group();
  function make(){
    const group=new T.Group();
    const barrel=spritePart([keg,18,22,9,11]);
    const rock=spritePart([vein,18,16,9,8]);
    const flash=spritePart([spark,7,7,3,4]);
    const halo=glow(texture,0xff560f,2,2,0,0,.03,.35);
    group.add(barrel,rock,halo,flash);
    root.add(group);
    return {group,barrel,rock,flash,halo};
  }
  const pool:ReturnType<typeof make>[]=[];
  return {root,update(powder:Powder|undefined,x:number,y:number,time:number){
    let n=0;
    if(powder)for(const c of powder.charges.values()){
      if(Math.abs(x-c.x)>32 || Math.abs(y-c.y)>22)continue;
      const {group,barrel,rock,flash,halo}=pool[n] ??=make();
      n++;
      const z=c.barrel ? 1 : .86;
      group.visible=true;
      group.position.set(c.x,c.y+z/7,z);
      barrel.visible=c.barrel;
      rock.visible=!c.barrel;
      const lit=c.fuse>0;
      const pulse=lit ? Math.floor(c.fuse*(c.fuse<.5?22:12))%2 : 0;
      (c.barrel ? barrel : rock).material.color.setScalar(pulse ? 3.5 : 1);
      halo.visible=lit || !c.barrel;
      halo.material.opacity=lit ? .64+.35*pulse : .17+.06*Math.sin(time*3+c.x);
      halo.position.y=lit && c.barrel ? .38 : 0;
      flash.visible=lit;
      if(lit){
        const tick=Math.floor(c.fuse*25);
        flash.position.set(((c.barrel ? 5 : 0)+tick%3-1)/22,((c.barrel ? 9 : 1)+tick%4)/22,.04);
      }
    }
    for(;n<pool.length;n++)pool[n].group.visible=false;
  }};
}
