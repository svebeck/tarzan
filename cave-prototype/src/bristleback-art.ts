import type {BossIntro} from './boss-intro.ts';
import {MathUtils} from 'three';
import {deathFinish,topple} from './death-art.ts';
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

export function bristleback(){
  const {group,materials,piece}=pixelRig(inks);
  const back=piece(flank,0,0,0);
  const farHip=piece(flank,0,0,-.05);
  const gut=piece(belly,0,0,-.02);
  const neck=piece(ruff,0,0,-.015);
  const chest=piece(mane,0,0,.01);
  const scar=piece([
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
  const hindFeet=[-.045,.024].map(z=>piece(hind,0,0,z));
  const frontFeet=[-.03,.04].map(z=>piece(fore,0,0,z));
  const paws=[-.03,.055].map(z=>piece(lifted,0,0,z));
  const shaded=[farHip,hindFeet[0],frontFeet[0],paws[0]];
  const mask=piece(helm,0,0,.08);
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
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    const start=enemy.rules.windup,end=start+enemy.rush;
    const rear=intro ? intro.pose : smooth(t,.06,.46)*(1-smooth(t,start-.29,start));
    const roar=intro ? intro.pose : smooth(t,BEAR_ROAR_AT,.47)*(1-smooth(t,start-.3,start-.1));
    const slam=enemy.pawSlam ? smooth(t,start-.18,start)*(1-smooth(t,start+.16,start+.48)) : 0;
    const drive=enemy.pawSlam ? 0 : smooth(t,start-.14,start)*(1-smooth(t,end-.04,end+.14));
    const rest=smooth(t,end-.04,end+.13)*(1-smooth(t,enemy.attackDuration-.32,enemy.attackDuration));
    const stride=intro ? intro.landing*9.42 : enemy.stride*.19;
    const pace=intro ? approach : (t<0 ? .45 : drive)*(1-enemy.collapse);
    const bob=Math.abs(Math.sin(stride))*pace*2;
    const shake=roar*Math.sin((intro?.age ?? t)*46);
    const breath=Math.sin(time*3)*(1-drive);
    const flash=1+enemy.hitFlash*5;
    for(const material of materials)material.color.setScalar(flash);
    for(const part of shaded)part.material.color.setScalar(flash*.48);

    // Rock back onto the haunches. The far foot steps forward to brace
    // while the front legs curl up and away from the floor.
    const hips=35+rear*4+bob;
    const shoulders=46+rear*30-drive*4-rest*4+bob+breath-10*slam;
    const liftPaws=enemy.pawSlam ? smooth(t,.1,.56)*(1-smooth(t,start-.16,start)) : 0;
    place(back,-34,hips);
    place(farHip,-21+13*rear,hips-2);
    place(gut,-17,30+17*rear);
    neck.visible=rear>.24;
    place(neck,-23-5*rear,32+22*rear);
    place(chest,-23-7*rear,shoulders);
    place(scar,-32,hips-10);
    scar.material.color.setScalar(flash+rest*(2+.7*Math.sin(time*16)));
    for(let i=0;i<2;i++){
      const phase=stride+i*Math.PI;
      const rearStep=phase+1.85;
      place(hindFeet[i],(i?-35:-19+13*rear)+Math.cos(rearStep)*pace*5,
        15+Math.max(0,Math.sin(rearStep))*pace*5+(i?0:Math.sin(rear*Math.PI)*4));
      frontFeet[i].visible=rear<.31 && liftPaws<.12;
      place(frontFeet[i],(i?-14:5)+Math.cos(phase)*pace*6-rear*9,
        25+Math.max(0,Math.sin(phase))*pace*6+rear*32);
      paws[i].visible=!frontFeet[i].visible;
      place(paws[i],(i?-15-2*rear:-3)+liftPaws*17,24+rear*(i?21:25)+shake+liftPaws*26);
    }
    const x=9-13*rear+2*drive-enemy.stagger*2;
    const y=shoulders-8+rear*13+shake-2*drive-rest;
    place(mask,x,y);
    place(mouth,x+14,y-15);
    place(chin,x+12,y-19-6*roar-rest);
    if(enemy.slamOpening)mask.material.color.setRGB(flash*2,flash*1.35,flash*.65);
    if(enemy.blockFlash)mask.material.color.setRGB(1+enemy.blockFlash,1+2*enemy.blockFlash,1+4*enemy.blockFlash);
    if(!enemy.hearts)topple(group,enemy,.8,.42);
    finish.enemy(enemy);
  }};
}
