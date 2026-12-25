import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import {castleEnemy} from './castle-enemies.ts';
import {alignActorSprites} from './pixel-sheet.ts';
import { panel } from './woodland-art.ts';
import {courtLiftY,LIFT} from './upper-castle.ts';

// Draw half a robe or armour plate about its centre seam.
function mirror(rows:string[]) {
  return rows.map(row=>row+[...row].reverse().join(''));
}

// boss-reference.png, centre. Same sprite on the lift and in combat.
export function kingRig() {
  const king=pixelRig();
  king.piece(mirror([
    '.........kkkkkkkkkk.......',
    '.......kkwwwhhhhhhlkk.....',
    '.....kkhhhlhhhkkhhhhwkk...',
    '....khhklhhhlkhhhhkhhlhkk.',
    '...khhhhhllkhhhhhhhkhlhhkk',
    '..khhlhhklllhhhkkhhhhllhhh',
    '..klhllkkkkrrkkhlhhlllklll',
    '.kllkkkRReeRRrrkkkllkoyyok',
    '.kkkRReRRRRRrrrrkyokkyyoyo',
    '.krReRRRrrrkkhhkyylyoooccy',
    'krRRRRrrrkkhwhhkyoooyyyook',
    'kRRRrrrdkhwlhhlkccckkkkssu',
    'kRRrrrdkhhhlhkksuuufffffff',
    'krRrrdkhwhlhkssufffffgffff',
    'krRrrkhhlllkssufffffgffufy',
    'krrrrkhhhhkssuuffffffffuuy',
    'kdrdklhhlhkssuuffffffuuuuy',
    'kddrkhkhhkssuuufffuuuuuuko',
    'kdrkhhllhkssuuuuuuuuuskkoy',
    'krRkhwhhkkkkkkkkkkkkyyoyRR',
    'krRklhlhkdcccooccckyyokRPe',
    'krklhhkkdcccyyoccooyokreRR',
    'krkhhlhkdcccoocccokyoorrrr',
    'krkhhlhkkkkkkkkkkkkkyyoyrr',
    'kdkhhhkrrrRReeRrrksukkkyyo',
    'kklhlhkrRRRReRRrrksuufffky',
    'kkhklkrRRRReRRrrdksuufffky',
    'khhlhkrRRRRRrrrdksuufffuko',
    'khhlkrRRRRRrrrdkcysuuffuko',
    'klhhkrRRRrrrdkcyoyoyyyyoko',
    'khhlkrrrdkkkkoockkcoooocck',
    'klhkkkkyyyyyykkknnkkkkkkkk',
    'khlhkddocccckffuuunnkk....',
    '.kllhkddkkkcooyouunnk.....',
    '..kkkkkkkyyyooouuunnk.....',
    '.......kyyyyoouuuuunk.....',
    '......kyywoooccnnnnnk.....',
    '......kcooooccckkkknk.....',
    '......kkkkkkkkk...kkk.....'
  ]),0,39,0,26);
  const crown=king.piece(mirror([
    '................k',
    '...............ky',
    '..............kyw',
    '......k.......kyy',
    '......kyk....kyyo',
    '...k..kyyk...kook',
    '...kykkooykkkoykP',
    '...koykyRkyyyyoRe',
    '....kookRkoccokrr',
    '....kyyoyoyyyyokk',
    '.....kcooyyoyyyyy',
    '.....koyyyooccccc',
    '....knkkkccpppppp',
    '...kssknpppccppph',
    '.kkffuunkppphhpph',
    'kfuusnnckkkphhhpp',
    '.kkssnpcphwkkkphp',
    '..kkncppphhwnkkph',
    '.kssncpplpkkkpcph',
    'kufuncppppppccphh',
    '.kkdccpphphhppccc',
    '..knnccppkkuffukk',
    '.knnffkkkufgusnkk',
    'kfffuufggfuunkwhh',
    '...kkfgfuunndkkkk',
    '...klgfsnnksnppcc',
    '...kggunknsuusnkk',
    '....kfnknsuffnsuu',
    '.....knknuffunsuf',
    '.......knufunsnuf',
    '........knunsnnsu',
    '.........knnnknns',
    '..........kkk.kkk'
  ]),-2,34,.02,17,25);
  king.piece([
    '....kkk....kkk',
    '...kphpk..kphk',
    '..kphpckkkphck',
    '..kppkyykppck',
    '.kppkorykppck',
    'kcppkoyocopkk',
    'kpppckkcoyypk',
    'kcpppppporock',
    '.kccpcccpkkk',
    '..kyocccokk',
    '..kcyyyook',
    '...kkkkkk'
  ],11,34,.06);
  return {king,crown};
}

export function royalCourt() {
  const group=new T.Group();
  const passengers=new T.Group();
  group.add(passengers);
  const width=LIFT.right-LIFT.left;
  const {rect}=panel(group,(LIFT.left+LIFT.right)/2,-.65,0,width,.65,22);
  rect(0,0,width*22,14,'#140c1c');
  for(let i=0;i<width*22;i+=22) {
    rect(i+1,3,20,10,'#54273a');rect(i+1,12,20,1,'#ffb74c');
    rect(i+3,4,16,6,'#281629');rect(i+9,5,4,4,'#c77336');rect(i+10,7,2,2,'#ffdf76');
  }
  for(const x of [LIFT.left+.28,LIFT.right-.28]) {
    const chain=panel(group,x,-.4,-.3,.36,36,22);
    for(let i=0;i<792;i+=12) {
      chain.rect(0,i,8,10,'#160d20');chain.rect(1,i+1,6,8,'#807085');
      chain.rect(2,i+2,4,6,'#170f1c');chain.rect(3,i+6,2,10,'#54445b');
    }
  }
  const {king,crown}=kingRig();
  passengers.add(king.group);
  king.group.position.set(16.6,.1,.15);
  const knights=[14.45,18.75].map((x,i)=>{
    const {group:guard,weapon:sword}=castleEnemy('knight');
    passengers.add(guard);
    guard.position.set(x,.12,.1);
    guard.scale.x=i ? -1 : 1;
    sword.position.set(9/22,19/22,.08);
    return sword;
  });
  alignActorSprites(passengers);
  return {group,update(t:number|null) {
    const y=courtLiftY(t);
    group.position.set(0,y,1);
    passengers.visible=t!==null && t<5.55;
    if(t===null)return y;
    crown.position.y=(34+(t<1.8 ? 0 : Math.round(Math.sin(13*t))))/22;
    for(const sword of knights) sword.rotation.z=-.2-.21*Math.sin(Math.PI*T.MathUtils.smoothstep(t,2.4,3.4));
    return y;
  }};
}
