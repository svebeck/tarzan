import * as T from 'three';
import {firedampView} from './firedamp-art.ts';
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
const sticks=[
  '..........kkk.....',
  '.........kypbk....',
  '.........kEkkbk...',
  '....kkkkkkbkkk....',
  '...kppgkppgkpgk...',
  '...kerRkerRkrRk...',
  '...kerRkerRkrRk...',
  '...kerRkerRkrRk...',
  '...kYYggggggcck...',
  '...kkkdmhhmdkkk...',
  '...krrkmwymkRRk...',
  '...kkkddmmdkkkk...',
  '...kggggggcccbk...',
  '...kerRkerRkrRk...',
  '...kerRkerRkrRk...',
  '...krRRkrRRkRRk...',
  '...kRRvRRRvRRvk...',
  '....kkkkkkkkkk....'
];
const fire=[
  '................O.............',
  '........O......O..............',
  '........O......Og.......O.....',
  '.........g....OggO......O.....',
  '........OgO..OgYYgO...Og......',
  '.....O..OgYOggYYYgO.OggO......',
  '.....OgOgYYYYYyYYYOggYgO...O..',
  '....OgYYYYYyyYyyYYYYYYgO..O...',
  '...OgYYYyyYyyyyyYyyYgYYgOOg...',
  '..OggYyyyYYyyyyyyyyYgYYYgggO..',
  '.OggYYYyyyywwywwyyyYyyyyYYgO..',
  '.OgYYYyyywwwwwwwwyyyyyyyYYgO..',
  'OgYYyyyywwwwwwwwwwwyyyyYYgO...',
  '.gYYyyywwwwwwwwwwwwwwyyyYYgO..',
  '..gYyywwwwwwwwwwwwwwwwyyyYYgO.',
  '.OgYYyywwwwwwwwwwwwwwwwyYYYgO.',
  '.OggYyywwwwwwwwwwwwwwwwyyyYgO.',
  '..OgYYYywwwwwwwwwwwwwwyyyYgO..',
  '..OggYYyywwwwwwwwwwwwyyYYggO..',
  '...OOgYYyyyywwwwwwwyyyYYggO...',
  '....OggYYyyyyyyyyyyyyYYggO....',
  '.....OggYYYYyyyyyyYYYYYgOO....',
  '......OOggYYYYYYYYYYgggOO.....',
  '........OOgggggYYgggOOO.......',
  '..........OOOOggOOOOO.........',
  '..............OO..............'
];
type Point={x:number;y:number};
type Blast=Point & {age:number;radius:number};

function detonation(texture:T.Texture){
  const root=new T.Group();
  const halo=glow(texture,0xff8428,1,1,0,0,0,.8);
  const lobes=Array.from({length:9},(_,i)=>{
    const flame=spritePart([fire,30,26,15,13]);
    flame.material.transparent=true;
    flame.material.alphaTest=.01;
    flame.material.depthWrite=false;
    flame.renderOrder=10+i;
    root.add(flame);
    return flame;
  });
  root.add(halo);
  return {root,update(b:Blast){
    const t=Math.min(1,b.age/.35),r=b.radius;
    root.position.set(b.x,b.y+1.23/7,1.23);
    halo.scale.setScalar(r*(1.9+t));
    halo.material.opacity=(1-t)**2*1.6;
    for(let i=0;i<lobes.length;i++){
      const flame=lobes[i],a=i*2.4+b.x;
      const f=Math.max(0,(t-i*.023)/(1-i*.023));
      const d=(1-(1-f)**3)*r*(i ? .38+.24*(i%3)/2 : 0);
      flame.position.set(Math.cos(a)*d,Math.sin(a)*d*.78+f*f*.9,i*.002);
      flame.scale.setScalar(r*(i ? .38 : .58)*(.25+.75*Math.sin(Math.PI*f**.65)));
      flame.material.color.setRGB(1.6,Math.max(.18,1.4-f*1.5),1-f);
      flame.material.opacity=(1-f**3)*Math.min(1,16*f);
    }
  }};
}

const spark=['...y...','.g.w...','..ywy..','ywwwygg','..wy...','.g.y.g.','...g...'];

export function powderView(texture:T.Texture){
  const root=new T.Group();
  const gas=firedampView();
  root.add(gas.mesh);
  const explosions:ReturnType<typeof detonation>[]=[];
  function make(){
    const group=new T.Group();
    const barrel=spritePart([keg,18,22,9,11]);
    const bundle=spritePart([sticks,18,18,9,7]);
    const rock=spritePart([vein,18,16,9,8]);
    const flash=spritePart([spark,7,7,3,4]);
    const halo=glow(texture,0xff560f,2,2,0,0,.03,.35);
    group.add(barrel,bundle,rock,halo,flash);
    root.add(group);
    return {group,barrel,bundle,rock,flash,halo};
  }
  const pool:ReturnType<typeof make>[]=[];
  return {root,update(powder:Powder|undefined,x:number,y:number,time:number,held:T.Object3D|null,blasts:Blast[]){
    root.visible=!!powder;
    if(!powder)return;
    for(let i=0;i<blasts.length;i++){
      if(!explosions[i]){
        explosions[i]=detonation(texture);
        root.add(explosions[i].root);
      }
      explosions[i].root.visible=true;
      explosions[i].update(blasts[i]);
    }
    for(let i=blasts.length;i<explosions.length;i++)explosions[i].root.visible=false;
    gas.update(powder.gas,x,y,time);
    let n=0;
    for(const c of powder.charges.values()){
      if(Math.abs(x-c.x)>32 || Math.abs(y-c.y)>22)continue;
      const {group,barrel,bundle,rock,flash,halo}=pool[n] ??=make();
      n++;
      const carried=held && c===powder.carried;
      const z=carried ? 1.36 : c.barrel || c.dynamite ? 1 : .86;
      group.visible=true;
      group.rotation.z=carried ? held.rotation.z : 0;
      if(carried){
        group.position.set(held.position.x,held.position.y+z/7,z);
        group.translateY(-.15);
      }else group.position.set(c.x,c.y+z/7,z);
      barrel.visible=c.barrel;
      bundle.visible=!!c.dynamite;
      rock.visible=!c.barrel && !c.dynamite;
      const lit=c.fuse>0;
      const pulse=lit ? Math.floor(c.fuse*(c.fuse<.5?22:12))%2 : 0;
      (c.dynamite ? bundle : c.barrel ? barrel : rock).material.color.setScalar(pulse ? 3.5 : 1);
      halo.visible=lit || rock.visible;
      halo.material.opacity=lit ? .64+.35*pulse : .17+.06*Math.sin(time*3+c.x);
      halo.position.y=lit && c.barrel ? .38 : 0;
      flash.visible=lit;
      if(lit){
        const tick=Math.floor(c.fuse*25);
        flash.position.set(((c.barrel ? 5 : 0)+tick%3-1)/22,((rock.visible ? 1 : 9)+tick%4)/22,.04);
      }
    }
    for(;n<pool.length;n++)pool[n].group.visible=false;
  }};
}
