import type {BossIntro} from './boss-intro.ts';
import {bearPose,hartHeart} from './guardian-attacks.ts';
import {MathUtils} from 'three';
import {deathFinish,topple} from './death-art.ts';
import {pixelLayers} from './pixel-sheet.ts';
import {pixelRig} from './forest-enemies.ts';
import {BEAR_ROAR_AT,type PatrolMonster} from './patrol-monster.ts';

// Hand-plotted from concepts/emberdeep/bristleback.png. Facing right, with
// separate weight-bearing and raised limbs so the claws keep their shape.
const inks={
  k:'#100b19',n:'#270f1e',d:'#481922',b:'#742526',c:'#a34026',f:'#d9662e',h:'#fa9d3e',t:'#ffd476',
  s:'#252033',v:'#454055',m:'#69667c',i:'#abb2c4',l:'#d8e6f4',w:'#fffdf3',
  a:'#a55829',g:'#ffa831',y:'#ffdd97',r:'#ab1821',e:'#ff420e',p:'#fd7054'
};

const mane=[
  '......................kkk....kkk',
  '...............kkkkkkkkthhkk..kfhfk..k',
  '................ktttthhhfkkhhkkfhfck.kck',
  '...........kkkkkkffhhhthhhfccfhfcfcckkcck',
  '............khhhffcccffhhhhhcccffcbfckcbk',
  '...........kkfcbbbchhhhhffhhhfcbcfbbccbbck',
  '........kkkffhhhhhhfffccbbccffcbdbcbdbbbdk',
  '......kkhhhhhffffcccbbbbbbbcccccbbdbddbdnk',
  '....kkfffffffffcbbbbbccfffhffbbbcbddbdddnk',
  '......kkkkbbcchhhhhhffccbbcfhhfcbbddbddnnk',
  '........kkbcfhhffccbbbcfffhfccfhfcbbddnnnk',
  '......kkccfhtfbbbbbcfhhttthhhffcfcbddbndnk',
  '.....kbcfhfccddbbcfhhfffccbbccffccbddbnnnk',
  '...kkbffccbbddbcfhhffccbbbdbbcffffbbbnnnnk',
  '..kfffcbbdddbcfhffccbbddbbcfffhffccbddnnnk',
  '.kffccbdddbbcffccbbddbbcfhhhfccbbbcdbbddnk',
  'kccbbddbbcfcfccbbbbcccfhhhfccbbdcbddbddnnk',
  '.kkdddbccffcbddbfffcffhhfccbbdbccddndndnnk',
  '..kddbcffcbbdbcfhfcbbchfccbbdbcfbddnbndnnk',
  '.kddbcffcdbbcffccbbdbcfcbdbbcffbdddbdndnk',
  '.kdbcccbdbbcfccbbddbfcbddbcfcbddddbbdnndk',
  'kdbbccbddbcfccbdddbfcbbdbbcbbddbdcbdnnbdk',
  'kdbccbdddbccbdddbcfcbddbcbbdddbbcbbdnnbdk',
  'kdbcbdnddbcbdddbcfcbddbbbddndbbfcbbdndbbdk',
  '.kdbdndbbddnddbcfcbnddbdddnndbccbbbdndbcbk',
  '.kddnnbdddnndbcbbdnddbddnnddbcbdbbdndbbdk',
  '.knndbddnnnddbcbdnnnddnnddbcbddbbdnndbdk',
  'knndddnnnnddbddnnnndnnndbbdddbddnnnddnk',
  'knndnnnnndddnnnnndnnnndddnddbddnnkndnk',
  '.knnnnndddnnnnnnnnnndddnnndddnnnknnnk',
  '..knnnnnnnnnnnnnnnnddnnnnddnnnknnknk',
  '...kknnnnnnnnnnnnnnnnnndnnnnknnkk.k',
  '.....kknnnnnnnnnnnnnnnnnnnknnkk',
  '.......kkknnnnnnnnnnnnnnknnkk',
  '..........kkkkknnnnnnkkkkkk',
  '...............kkkkkk'
];

const flank=[
  '..............kk..kk',
  '...........kkkffkkcbk',
  '........kkkkffcfccbbbk',
  '......kkhffccbbbbbbdddk',
  '....kkffcbdbbbbcbdddbdk',
  '.....kbbbbbcccbcbdndddk',
  '...kkfcccfccbbddbdnnnndk',
  '..kfcffccbbdddbdbbdnnnnk',
  '.kffccbbbddbdbbddbdnnnnk',
  'kcccbbbbddbbdbbdddbdnnk',
  '.kkdbbddbbddbbddddbdnnk',
  '.kdbbbbbddbbdbbdbbbbdnk',
  'kbdbbbddbbddbbdbbdbddnk',
  'kbbbbdbbbddbbdbbddbddnk',
  '.kbbdbbddbbdbbbdddbbdnk',
  '.kbdbbdbbbdbbbdddbbdnk',
  'kdbbbdbddbbdbdddbbbdnk',
  'kdbbdbbdbbdbdddbbdndk',
  'kdbdbbdbbddddbbddndnk',
  '.kddbbdddbdbbbddndnk',
  'kndbbdddbdbbdddndnk',
  'kndbdddbbbddndddnk',
  'knddddbbdddnndnnk',
  '.knddbdddnnndnkk',
  '.kdddddnnnknkk',
  'kddnddnnnkkk',
  'kdnndnnkk'
];

const hind=[
  '......cbbbbbddn',
  '....ccbbbbbdddn',
  '...ccbbbbbdddn',
  '..kbbbbbddndnk',
  '.kbbcbbddnnnk',
  'kbbcbddnnnnk',
  'kbbbddnnnnk',
  '.kbddnnnnnk',
  '.kddbbccbbdkkk',
  'kdbcffcbbccbcckk',
  'kdbfccbdcbdbklyyk',
  'kdbcbklykklyk.klyk',
  'kdbbdkkywkkywk..kk',
  '.kkkkkkkykkkyk',
  '........k...k'
];

const fore=[
  '........kkkkkk',
  '.....kkkccbbbdkk',
  '...kkcffccbbbbbdkk',
  '..kcfccbbbbccbbbbbkk',
  '.kfcbbbcfffcbbbddbbck',
  'kccbbcfhfccbbbdddbbbck',
  'kkbbcfhfcbbcffcbbdbbbck',
  '.kbcffccbcffcbbbcbddbbk',
  'kbcffccbcfcbbbbbbcbbddbk',
  'kbcfcbdbfcbbddbbbcbbbdnk',
  'kbfcbdcfcbdddbbbdbccbdnk',
  '.kcbdbccddndbcbbddbcbnnk',
  '.kbddbbddndbcbbddbddbdnk',
  '..kddbdnndbcbbddbbdddnk',
  '..kdbdnnddbbdddbbbbddnk',
  '...kbdnndbbdddbbcccbbdk',
  '....knnddbdddbbcbbbccbdk',
  '.....knndddndbcbbddbbbdkk',
  '......knndndbccbbdbccbcbck',
  '.......knnndbcbbdbcbbdcbbck',
  '........knndbcbdbbdbbdkklyk',
  '.........kndbbdklykklwk.klyk',
  '..........kndddkkwlk.kyk..kk',
  '...........kkkkkkkyk..kk',
  '..................kk'
];

const lifted=[
  '......................kkkkkk',
  '....................kkcfccbkkyykk',
  '..................kkcfcbddbk..klwk',
  '.......kkkkkkk...kcfcbddbccck...kyk',
  '.....kkcfccbbbkbbffcbdbbccbbkkyk..k',
  '...kkcfccbbbbccfffcbbcbdddbbk.klwk',
  '..kcfccbbbcffcccfcbcbbddnbbbck..klk',
  '.kfcbbbccffccbbfcbbdbddnbbbbdkk..kk',
  'kfcbccffccbbccfcbbdbddndbbddnklyk',
  'kkbcffccbbccfcbddbbddnndddnnnk.kwk',
  '.kcffcbbbcfccbddbbddnnknnnnnk...klk',
  'kcfccbbbcfcbdddbbdnnnkkkkkkk.....kk',
  'kfcbbdbcfcbdndbbdnnnk',
  'kccbddbcbbdnndddnnnk',
  'kbcbdbcbddnnddnnnnk',
  '.kbddbbddnndnnnnkk',
  '.kddbdndnndnnnkk',
  '..knddnndnnnkk',
  '...knnnnnnkk',
  '....kkknnk',
  '.......kk'
];

// Fill the long back and throat that unfold between the shoulders and
// hips when standing. These tufts tuck behind the mane on all fours.
const ruff=[
  '......bddddddddnnnnnnnnnnnnnnnnnnnddd',
  '.....bbddddnddnnnnnnnnnnnnnnnnddbbdddd',
  '....ccbddndddnnnnnnnnnnnnnnnnddbcbddndk',
  '...cfcbdddddnnnnnnnnnnnnnnnnddbcbddddnk',
  '..kfccbdddbbdnnnnnnnnnnnnnnddbcbddndnnk',
  '.kfccbdddbbbddnnnnnnnnnnnndbbcbddnnnnnk',
  'kfcbbddbcbbddnnnnnnnnnnnnndbcbddnnknnk',
  '.kbbddbcbbdddnnnnnnnnnnnndbbbdndnknnk',
  '.kbddbcbbdddndnnnnnnnnnndbbbdndnknnk',
  'kdddbcbdddnddnnnnnnnnnndbbbddnnnnnk',
  'knndbbdddnddnnnnnnnnnnndbbddnnnnnk',
  '.kdbdddnnddnnnnnnnnnnnndddndnnnnk',
  '.kddndnndnnnnnnnnnnnnndddnndnnnk',
  'knndnnndnnnnnnnnnnnnnndnnndnnnk',
  'knnnnndnnnnnnnnnnnnnnnnnndnnnk',
  '.knnnnnnnnnnnnnnnnnnnnnnnnnnk',
  '.kknnnnnnnnnnnnnnnnnnnnnnnnk',
  '...kkknnnnnnnnnnnnnnnnnnnkk',
  '......kkkkkkkkkkkkkkkkkkk'
];

const belly=[
  '....nnnnddbbbbbbbbdnnnn',
  '...nnndddbbbcccbbbbdddnn',
  '..nnndddbbcccbbbcbbbbddnk',
  '.nnndddbbcbbdddbbcbbbddnk',
  '.nndddbcbbddbdddbbcbbddbk',
  'nnndddbbbddbbdddbbccbbdbk',
  'nndnddbbdddbbbdddbbcbbdbbk',
  'nnnndbdddndbcbbdddbbcbbdbk',
  'nnnddddddnddbbbbdddbbbddbk',
  'nnndndddnnnddbbccbbdbbdndk',
  'knnnnnddnnndddbbcbbdbbdnk',
  'knnnndddnnnndddbbbbbdndnk',
  '.knnnddnnnnnddddbbbddndk',
  '.knnnnnnndnnddddbbdddnnk',
  '..knnnnnndnnddddbddndnk',
  '...knnnnndnndddbdddnnnk',
  '....knnnnndndddddnnnnk',
  '.....knnnndndddnnndnk',
  '......knnnnnddnnndnk',
  '.......knnndnnnnnnk',
  '........knnnnnnknk',
  '.........knnnkk.k',
  '..........kkk'
];

const helm=[
  '...kkkkk.......kkkk',
  '..kfhhfck.....kfcbbk',
  '.khfcccfckkkkkfbbddk',
  'kfcbdndbcvlwwlikddnk',
  'kcbndkndbvvmilllikk',
  'kbbnkkknksvmsvmilllk',
  '.kdnkkknkkiiiiliivmlk',
  '..kkndkkmagimmmilllimk',
  '...kkksviyimmagmmmilliikkkk',
  '..ksviimvmmiiiwllliaglivmik',
  'kkvillmvvskkkkkkssmiyivklivkkk',
  'kmmvvsskkkviivsskkkkkkikvskssk',
  '.kkkkkkksmiillksseeegkkmssksk',
  '.......kviygilmkskryekmivvkkk',
  '......kvimiiilllkssskvmlimsk',
  '.....kvimiillkksvvmvmiiiiiik',
  '....kvygilkksvmmvvvmkkkyyyk',
  '....kimiikkvmivvmvkk..klwkkk',
  '....kkkkk.smavvvvk....klwkyk',
  '..........ksivvmk.....kwkklk',
  '...........ksvagk.....kyk.kk',
  '............ksvmk.....kk',
  '.............kssk',
  '...............kk'
];

const throat=[
  '....kkkkkkkkk',
  '..kkcbbbbdddk',
  '.kcbddnnnnnnk',
  'kcbdnnnnnnnnk',
  'kcbnnnkkkkknk',
  'kcbnnnkkkkknk',
  'kcbdreknnnnnk',
  'kdbdrpennnnnk',
  'kdbbrpernnnk',
  '.kdbbrerrnk',
  '..kddbbddk',
  '...kkkkkk'
];

const jaw=[
  '...........k..k',
  '...rpe....kykklk',
  '..bdpperrklwkywk',
  '.kdbreperkywllk',
  'kndbbrrrrkkyyk',
  '.kndbbddddkkk',
  '..knndbbccbbk',
  '....kndddddk',
  '.....kknknk',
  '.......k.k'
];

// The Hart shares the charge and paw joints, with a split antler crown
// and a hollow skull in place of Bristleback's visor.
const slate={...inks,n:'#131220',d:'#242333',b:'#39384a',c:'#535465',f:'#82828d',
  h:'#b0bdd2',t:'#dcfaff',r:'#193d9a',e:'#409fff',p:'#87feff',o:'#bb8961',
  u:'#393c1b',q:'#76791b',j:'#adb532',z:'#eadcca'};
const antlers=[
  '................kk',
  '...............kyzk',
  '..............kyzk',
  '.............kyzk.......k',
  '.......k....kyzk.......kzk',
  '......kyk..koyzk......kzk',
  '..k...kyk..koyzk......kzk',
  '.kyk..kyzk.koyzk.....kyzk',
  '.kyk..koyzkyoyyzk..kkyzk',
  '.kyk..koyyyyooyyzkkzyok',
  'koyzk..kkoyyoooyyyookk',
  'koyzk....kkkoooyzokk',
  'koyyzk......kkoyyzk..k',
  '.koyyzk......koyyzk..kzk',
  '..koyyzzkkkk.koyyzk..kzk',
  '...kkoyyyyzzkkoyyyzk.kyzk',
  '.....kkooyyyzzoyyyzk.koyzk',
  '.......kkkooyyyyyyyzk.koyzk',
  '..........kkkkooyyyyzkkooyzk...k',
  '..............kkkooyyyyyyyzk..kzk',
  '.................kkkooyyyyyzkkzyok',
  '....................kkkkooyyyyyyok',
  '........................kkooyyyok',
  '..........................koyyyok',
  '...........................koyyok',
  '............................koyyk',
  '.............................koyk'
];
const boulder=[
  '...........kkkkkkkk',
  '........kkkfffhhfffkk',
  '......kkffhhfffffcccck',
  '....kkffhffffffcccbccck',
  '...kfffffffcccccbbbccck',
  '..kfffcffccccccbbbcccbk',
  '.kfffccccccbbbdbbbcccbk',
  '.kffccccbbbbdddbbccbbdk',
  'kfccccbbbbddkdbbccbbddk',
  'kcccbbbbdddkdbbccbbddnk',
  'kcbbbbdddnkdbbccbbddnk',
  'kbbddddnnkdbbccbbdddnk',
  '.kddnnnnkdbccbbbdddnk',
  '.knddnnddbbbbdddddnnk',
  '..knddddbbbddddnnnnk',
  '...knnddddddnnndddk',
  '....kknnnnnnnddbbk',
  '......kkknddddnkk',
  '.........kkkkkk'
];
const lichen=[
  '.........jjjq..jj',
  '......jjjqqjjjqjqqq',
  '...jjjqqqqqqqjqqqquuq',
  '..jqqqjuqqquqquqjuuuqu',
  '.qqjuquuuqjuququu..uqu',
  'qquuqu..uqquuquu...uq',
  'qu.uqu..uq..uqu....u',
  'u..uqu..uq..uqu',
  '...uq...u...uq',
  '...u........uq',
  '............u'
];
const quartz=[
  '........k','.......ktk','......ktpek','.....ktppek....k','.....ktpeer...ktk',
  '..kk.kpeeer..ktpek','.ktpkkeeerk.kpeer','kteepkkerk.keeerk',
  '.keerkkrrekkrrrk','.krrkfrreerkrrk','..kkffkrrrkkk'
];
const stonePaw=[
  '.....kkkkkkk',
  '....kcfhfffck',
  '...kfffcfccbbk',
  '..kfccccbbbddk',
  '.kccbbbdddnnbk',
  '.kbdddnnddbbk',
  '.knddbbcccbk',
  '..kbhffffcbk',
  '..kfcccbbbbkk',
  '.kcccbbddbcbckk',
  'kccbbdccfbbbccck',
  'kbbddcfcbdbbfbbck',
  'kddbcccbdbcfbddbk',
  'kndbbbdddbbbdddnk',
  '.kkkkkkkkkkkkkkk'
];
const skull=[
  '..........kkkkkkkk',
  '....kkkkkkoyyywwyykk',
  '...kkyyyoyywwwwwwyyyk',
  '..kyyoooyyywwyywwwwyyk',
  '.kyookkoyywwyoyywwwwyk',
  'kkokk.koyyyyooyywwwwyyk',
  'kkk..koyyyookkoyyywwwyk',
  '....koyyookkkkkooyywwyyk',
  '....koyoookreerkoyywwwyyk',
  '...koyyookrepwekoyyywwyyk',
  '...koyyyokreeeekoyywwyyoyk',
  '....koyyookrrrkoyyywwyyoyyk',
  '.....koyyyokkkoyyywwyyyoyyk',
  '......koyyyyyoyyywwyyyoyyyyk',
  '.......koyyyyyyyyyyyyoyyyoyk',
  '........koooyyyyyyyoyyyokkoyk',
  '..........kkkooyyyoyyyokkkoyk',
  '.............kkkooyyyyokkkoyk',
  '................kkooyyyokoyyk',
  '..................kkoyyoyyyk',
  '....................koyyyoyk',
  '.....................kkokkk'
];

const tine=[
  '........kk','.......kyzk','......kyzk','.....kyzk','....kozk','...koyzk',
  '...koyzk','...koyyk','..koyyyk','..koyyyzk','..koyyyzk.....kk',
  'k.koyyyzk....kyk','kykoyyyyzk..kyzk','koyyyyyyzkkkyzk',
  '.koyyyyyyyyzokk','..kkoyyyyyook','....koyyzzkk','.....koyyzk',
  '......koyyzk','.......koyyzk','........koyyzk','.........koyyzk',
  '..........koyyyzk','...........koyyyzk','............koyyyzk',
  '.............koyyyzk','..............koyyyzk','...............koyyzk',
  '................koyyk','.................kkk'
];
const crown=pixelLayers([antlers,0,9],[tine,13,0],[antlers,20,23]);
const snout=[
  '.......kkkoywwwwyyyk','......koyyywwwyoyyyyk',
  '.....koyywwwwyoyyyyyk','....koyyywwwyoyyyyooyk',
  '...koyyyywwyoyyyyokoyk','..koyyyywwyyoyyyokkoyyk',
  '.koyyoyyywyyyyyookkkyyk','koyyookyywyyyyyyokkkoyk',
  '.koookkyywyyoyyyokkkoyk','..kkk.koyyyoyyyyokkkoyk',
  '......koyyyyyyyookkoyyk','.......kooyyyyyyokoyyzk',
  '........kkoyyyyyyyyyyyk','..........koyyyyyyyoyzk',
  '...........kkoyoyyokyzk','.............koyyk.koyk',
  '..............koyk..kyk','...............kyk..kyk',
  '................kk...kk'
];
const deathMask=pixelLayers([skull,0,0],[snout,10,14]);
const crag=pixelLayers([boulder,2,18],[boulder,15,12],[boulder,0,7],[boulder,9,0],
  [lichen,11,0],[lichen,0,9]);
const shoulder=pixelLayers([crag,0,25],[crag,28,18],[crag,17,5],[quartz,23,0],[lichen,30,11]);
// A cold light set into the split stone, with a bright facet on each lobe.
const frozenHeart=[
  '....kkkk....kkkk....',
  '...kppppk..kppppk...',
  '..kpttttpkkeeettpk..',
  '.kptwwtttpppeeeetpk.',
  'kptwwttpppttpeeeeepk',
  'kptwttpppttttpeeeepk',
  'kpttppppttwwtpeeeepk',
  'kepppppttwwttpeeeerk',
  '.kepppepttttpeeerrk.',
  '..kepeeepptpeeerrk..',
  '...kepeeepppeeerk...',
  '....kepeeppeeerk....',
  '.....kepepeeerk.....',
  '......kepeeerk......',
  '.......keeerk.......',
  '........keek........',
  '........kprk........',
  '.........kk.........'
];
const haunch=pixelLayers([crag,0,14],[crag,14,7],[boulder,5,9],[quartz,5,0],[lichen,4,10]);
const pillar=pixelLayers([stonePaw,0,38],[stonePaw,11,38],[stonePaw,18,38],
  [boulder,4,28],[boulder,8,17],[boulder,14,5],[boulder,1,7],[lichen,3,7],[quartz,8,0]);
const foreleg=pixelLayers([pillar,0,17],[crag,6,0],[quartz,10,2],[lichen,12,13]);
const liftedStone=pixelLayers([stonePaw,18,14],[stonePaw,10,16],[boulder,4,6],[lichen,7,5],[quartz,2,0]);

export function bristleback(hart=false){
  const {group,materials,piece}=pixelRig(hart ? slate : inks);
  const back=piece(hart ? haunch : flank,0,0,0);
  const farHip=piece(hart ? haunch : flank,0,0,-.05);
  const gut=piece(belly,0,0,-.02);
  const neck=piece(ruff,0,0,-.015);
  const chest=piece(hart ? shoulder : mane,0,0,.01);
  const scar=hart ? piece(frozenHeart,0,0,.058,1+hartHeart.width/2,1+hartHeart.height/2) : piece([
    '.......r...r',
    '......er..er..r',
    '.....ger.ge..er',
    '....yge.yy..er',
    '...yge.yg..ge',
    '..yge.yg..yg',
    '.gg..yg..yg',
    '.e..yg..gg',
    'r..gg..ge',
    '...e..er',
    '..r..r'
  ],0,0,.022);
  const hindFeet=[-.045,.024].map(z=>piece(hart ? pillar : hind,0,0,z));
  const frontFeet=[-.03,.04].map(z=>piece(hart ? foreleg : fore,0,0,z));
  const paws=[-.03,.055].map(z=>piece(hart ? liftedStone : lifted,0,0,z));
  const shaded=[farHip,hindFeet[0],frontFeet[0],paws[0]];
  const mask=piece(hart ? deathMask : helm,0,0,.08);
  if(hart){
    const far=piece(crown,62,43,-.022);
    far.scale.x=-1;
    mask.add(far,piece(crown,-38,46,-.01));
    shaded.push(far);
  }
  mask.name='grizzly';
  const mouth=piece(throat,0,0,.06);
  const chin=piece(jaw,0,0,.07);
  chin.name='bear-jaw';
  const finish=deathFinish(group);
  const smooth=MathUtils.smoothstep;
  function place(mesh:typeof mask,x:number,y:number){
    mesh.position.x=Math.round(x)/22;
    mesh.position.y=Math.round(y)/22;
  }
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number,intro?:BossIntro){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const approach=intro ? 1-intro.landing : 0;
    group.position.set(enemy.x-approach*2.35*enemy.facing,enemy.y,1.05);
    group.scale.x=enemy.facing;
    group.rotation.z=0;
    const pose=bearPose(enemy,time,acc,intro);
    const {t,start,rear,stomp,drive,rest,stride,pace,bob,shoulders,chestX}=pose;
    const roar=intro ? intro.pose : smooth(t,BEAR_ROAR_AT,.47)*(1-smooth(t,start-.3,start-.1));
    const shake=roar*Math.sin((intro?.age ?? t)*46);
    const flash=1+enemy.hitFlash*5;
    for(const material of materials)material.color.setScalar(flash);
    for(const part of shaded)part.material.color.setScalar(flash*.48);

    // Rock back onto the haunches. The far foot steps forward to brace
    // while the front legs curl up and away from the floor.
    const hips=(hart ? 78 : 35)+rear*4+bob;
    const liftPaws=stomp ? smooth(t,.1,.56)*(1-smooth(t,start-.16,start)) : 0;
    place(back,hart ? -72 : -34,hips);
    place(farHip,(hart ? -50 : -21)+13*rear,hips-2);
    place(gut,hart ? -29 : -17,(hart ? 54 : 30)+17*rear);
    neck.visible=rear>.24;
    place(neck,-23-5*rear,(hart ? 59 : 32)+22*rear);
    place(chest,chestX,shoulders);
    if(hart){
      scar.position.set(pose.x,pose.y,scar.position.z);
      const pulse=Math.pow(.5+.5*Math.sin(time*9),4);
      scar.material.color.setScalar(flash+(enemy.opening ? .65+1.6*pulse : .7*pulse));
    }else{
      place(scar,-32,hips-10);
      scar.material.color.setScalar(flash+rest*(2+.7*Math.sin(time*16)));
    }
    for(let i=0;i<2;i++){
      const phase=stride+i*Math.PI;
      const rearStep=phase+1.85;
      place(hindFeet[i],(hart ? i ? -74 : -46+13*rear : i ? -35 : -19+13*rear)+Math.cos(rearStep)*pace*5,
        (hart ? pillar.length : 15)+Math.max(0,Math.sin(rearStep))*pace*5+(i?0:Math.sin(rear*Math.PI)*4));
      frontFeet[i].visible=rear<.31 && liftPaws<.12;
      place(frontFeet[i],(hart ? i ? -36 : -7 : i ? -14 : 5)+Math.cos(phase)*pace*6-rear*9,
        (hart ? foreleg.length : 25)+Math.max(0,Math.sin(phase))*pace*6+rear*32);
      paws[i].visible=!frontFeet[i].visible;
      place(paws[i],(hart ? i ? -31 : -10 : i ? -15-2*rear : -3)+liftPaws*17,(hart ? 64 : 24)+rear*(i?21:25)+shake+liftPaws*26);
    }
    const x=(hart ? 2 : 9)-13*rear+2*drive-enemy.stagger*2;
    const y=shoulders-(hart ? 6 : 8)+rear*(hart ? 7 : 13)+shake-2*drive-rest;
    place(mask,x,y);
    place(mouth,x+14,y-(hart ? 22 : 15));
    place(chin,x+12,y-(hart ? 25 : 19)-6*roar-rest);
    if(enemy.spell==='hart' && !enemy.opening)mask.material.color.setRGB(.65,1.9,3.4);
    if(enemy.slamOpening)mask.material.color.setRGB(flash*2,flash*1.35,flash*.65);
    if(enemy.blockFlash)mask.material.color.setRGB(1+enemy.blockFlash,1+2*enemy.blockFlash,1+4*enemy.blockFlash);
    if(!enemy.hearts)topple(group,enemy,.8,.42);
    finish.enemy(enemy);
  }};
}
