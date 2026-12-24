import * as T from 'three';
import { swordSweep } from './sword-sweep.ts';
import { pixelRig } from './forest-enemies.ts';
import { deathFinish, topple } from './death-art.ts';
import type { PatrolMonster } from './patrol-monster.ts';

type Guard='knight'|'swordsman'|'axeman'|'archer'|'vampire';
const smooth=T.MathUtils.smoothstep;
export const arrowPixels=['..............hk','Rrk...........lhk','ooyyyyyyyyyyyiiwwk','Rrk...........lhk','..............hk'];
const skull=[
  '....kkkkkkkk','..kkhwwwwwhhkk','.khwwwhhhhhhlmk','.kwhhhhhhhhhlmk',
  'khhhlhhhhhlhhhlk','klmlllhhlmllhlhk','kmllkkkkhlkkkkhk','klhlkkrRkkkRekkk',
  'klhhkkookkkyoklk','.kmhlkkkhmkkklk','.klhhhlhkkhhlhk','..kkmhhlkkhhhkk',
  '....klhkhkhkhk','....kmkkkkkkk','.....klhlhlhk','......kkkkkk'
];
const count=[
  '..kkk....kkkkkkk','..ksnkkkkbffbbbnk','...knssbfmfbssnnnk','...knnnsbbbnnnnnsk',
  '....knnnsnnnllhhk','kk..knsnknllhhhhlk','klmkkbnkllkkklhlkk',
  '.klhlmklhlRRekhek','.kmlhlklhhlllhmk','..kkmlklhlhhhlhhk',
  '....kkkmllhllllk','.....kmlhlkrrrkk','.....kkmlhkwrwk',
  '.......kmhlrrrk','........klhhlk','.........kkkk'
];
const axe=[
  '.......kkk.......k','......kyyyk.....khk','......kockk...kkihk','..kk..kcckkkkkliiwk',
  '.khhkkkgggffmiiihwk','khiiilkoookjiiiiwwk','khiitakywykttaiiwhk',
  '.khikkkoookffaaiihk','..kk..kcckkkftaawhk','......kcck..kkftihk',
  '......kcck....kkahk','......kcck......kk','......kcck','......kcck',
  '......kcck','......kcck','......kcck','......kcck','......kcck','......kcck',
  '......kllk','......khhk','......khlk','......kcck','......koyk','.......kk'
];
const sword=[
  '.....k','....khk','...kiwwk',...Array(15).fill('...kaiwk'),
  '...ktihk','kk.ktihk.kk','kykkkkkkkyk','.koyyRyyok','..kkoyokk',
  '....kck','...khhk','...klhk','....kck','...kyyk','....kk'
];

// Horned visor and gilded black plate of the king's household guard.
const visor=[
  '.k...............k','.kgk............kgk','.kufkk..kkkk..kfuk',
  '..kufgkkggjfkkguk','...knfgfgjgffgfnk','....kufgfffuffnk',
  '....kfuggfggufnk','....kgjuuguyguuk','....knkkkkykkkkkk',
  '....kuneRroReernk','....kunukkokkkunk','....kfuufgygfunuk',
  '.....kgufufufunk','.....kfnunununk','......knununuk','.......kknnnkk',
  '.........kkk'
];
const plate=[
  '...kkkkkkkkkkkk','.kgjfggrrrggffukk','kjgffufgyyguffguk','kgfuuunfoofuuunuk',
  'kunnkkufggfuukkuk','.kkkuunuffununkk','...kfgfuufufguk','...kuufggggfuuk',
  '...knnuuffuunnk','..kkkyyyooyyykkk','..kddoooVyoooddk','..kuuukkookkuunk',
  '.kgfuunurrnuufguk','.kunnnnkrrknnnnuk','..kkkkkrrRrkkkkk'
];
const greatsword=[
  '......k','.....khk','....kjwwk','...kgjiwwk',...Array(17).fill('...kfgjiwk'),
  '...kfyoyik','k..kugyfuk..k','kykkkkokkkkyk','koyyyyVyyyyok','.kkkooyoookk',
  '.....kck','.....kdk','.....kck','.....kyk','......k'
];

export function castleEnemy(kind:Guard) {
  const {group,body,materials,piece}=pixelRig();
  const knight=kind==='knight',vampire=kind==='vampire',bow=kind==='archer',heavy=kind==='axeman' || knight;
  const cape=vampire || knight ? piece([
    '........k.............k','........krkk.......kkrk','........kRRRkkkkkkRRRk',
    '.........krRRRRRRRRrk','........knnrRRRRRrrnk','.......knsnnrrrrrnnnk',
    '......knsnnsnnnnnsnnk','.....knsnbnsnnnnnsnnk','.....knsnbsnsnnnnsnnk',
    '....knssbsnsnnsnnsnnk','...knssbsnnsnnnsnsnnk','...knsbsnnsnnnnsnsnnk',
    '..knsbsnnsnnnnnsnsnnk','..knbsnnnsnnnnnsnnsnk','.knbsnnnsnnnnnnsnnsnk',
    'knbsnnnsnnnnnnnsnnnsk','kssnnnsnnnnnnnnsnnnsk','knnnnsnnnnnnnnnsnnnnk',
    'knnnnnnnnnnnnnnnnnnnk','krrnnnnnkrrnnnnnkrrnk','kRrkrrrkkRRkrrrkkRrkk','kk..kkk..kk.kkk..kk'
  ],-1,25,-.06,14,2) : null;
  const legs=[-1,1].map(side=>piece(knight ?
    ['.kkkkkk','kgffuuk','kfuunnk','.kununk','kjfgfuk','kufunkk','kfunuk','kguunk','kfuunkkk','kugggffuk','kkkkkkkkk'] :
    vampire ? ['kkkkkk','kffssk','kbbnsk','ksssnk','knnnnk','ksbbsk','knssnk','knnnnk','ksssnkkk','kbssssssk','kkkkkkkkk'] :
    ['.kkkkk','.klhhk','..klhk','..klhk','.khhlk','.klhmk','..klhk','..klhk','.klhlkkk','.khhhhhlk','..kkkkkk'],
    side*3,11,side*.012,3));
  piece(knight ? plate : vampire ? [
    '.kkkkkkkkkkk','kbbrRRhhRRrbk','kbnsrrhhrnsbk','ksnnsryrsnnsk','knsnsnynsnsnk',
    '.knnsnonsnnk','.ksnsnhnsnsk','.ksnnhhhnnsk','.knnnhhhnnnk','.krrroyrRRrk',
    '.kRRroyoRRrk','.knnnsnsnnnk','knsnnnsnnnsnk','kssnnnsnnnssk','kkknnkkknnkkk'
  ] : [
    '.kkkkkkkkkkk','kllhhhhhhlhmk','klkkkllkkkkhk','khhhhhhhhlhhk','kllkkllkkkllk',
    '.klhhhhhhhlk','.klkkllkkklk','..klhhhhhlk','...kkllkkk','....klhk',
    '.kkkklhkkkkk','kddcoyyhoccdk','khhkkookkhhlk','.klhlhhlhhmk','..kkkkkkkk'
  ],knight ? -8 : -6,24,0);
  const head=piece(knight ? visor : vampire ? count : skull,1,24,.03,knight ? 10 : 8,13);
  const helmet=heavy && !knight ? piece(['.....kkk','....koyok','..kkkoyokkk','kkmmmgymmmgkk','kjjgffoffgjjk',
    'kmfgggogggfmk','kookkkokkkook','kkkkkkkkkkkkk'],-8,14,.01) : null;
  if(helmet){
    helmet.scale.x=1.2;
    head.add(helmet);
  }
  if(!vampire && !knight) piece(['..kkkkkkkkk','kkrRRRRRRRrk','krRRrrrrrrkk','kkrrkkkkkkk','krrk','kk'],
    -7,24,.05);
  const arm=piece(knight ? ['kkkkk','kgjfuk','kfuuok','kunnuk','kkkkk'] : vampire ? ['kkkkkk','kbbssk','kffbbk','ksssnk','kbbssk','kssnnk','klhhhk','khhlhk','kkhkhk'] :
    ['kkkkk','khlhk','klhlk','kkkkk'],0,19,.06,0,2);
  const weapon=piece(bow ? ['.kk','..kck','...kpk','....kpk','.....kck','.....kock',
    '......kpk','......kpk','......kpk','......kck','......kok','......kyk','......kok',
    '......kck','......kpk','......kpk','......kpk','.....kock','.....kck','....kpk','...kpk','..kck','.kk'] :
    vampire ? ['..kk..kk','..khkkhk...k','kklhhhlkkkkh','klhhhlhhhhhk','kkmlhhlkkkk','..kkkkk'] :
    knight ? greatsword : heavy ? axe : sword,9,17,.08,bow ? 6 : vampire ? 3 : knight ? 6 : heavy ? 8 : 5,bow ? 11 : vampire ? 3 : knight ? 27 : heavy ? 21 : 24);
  const sweep=!bow && !vampire ? swordSweep(body,heavy?40:38,heavy?1.13:.53,heavy?-1.94:-1.6) : null;
  const fingers=bow ? piece(['.kkk','khhlk','klhlk','kmlhk','.kkk'],0,0,.1,2,2) : null;
  const hood=bow ? piece(['....kkkkkkkkk','..kkaiiiiiaaakk','.kaatttaaattiakk',
    'kattvvvvtttttaak','katvkkkkkkkkkkak','ktvk..........kk',
    'ktvk','kavk','ktvk','.ktk','..kk'],-8,15,.01) : null;
  if(hood)head.add(hood);
  const shaft=bow ? piece(arrowPixels,8,28,.09,9,2) : null;
  if(shaft)shaft.name='nocked-arrow';
  const strings=bow ? [-1,1].map(()=>piece(['lllllllllll'],0,0,.07)) : [];
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    const impact=enemy.rules.windup;
    const strike=smooth(t,impact-(heavy ? .22 : .16),impact+.015);
    sweep?.(smooth(strike,.23,1),smooth(t,impact-.028,impact+.19));
    const wind=smooth(t,0,impact-(heavy ? .22 : .16))-strike;
    const hit=strike*(1-smooth(t,impact+.09+enemy.rush,impact+.53+enemy.rush));
    const brace=enemy.guardPose,fall=enemy.collapse;
    const walk=enemy.canAttack && !bow ? Math.sin(enemy.stride*.48) : 0;
    group.position.set(enemy.x,enemy.y,1.04);
    const scale=knight ? 1.18 : 1;
    group.scale.set(enemy.facing*scale,scale,1);
    group.rotation.z=enemy.facing*enemy.stagger*.58;
    body.rotation.z=bow ? 0 : .12*wind-(vampire ? .48 : .22)*hit;
    body.position.y=vampire && enemy.hearts ? .13+.07*Math.sin(time*5)+.22*wind : .042*Math.abs(walk);
    head.rotation.z=.035*Math.sin(time*4)-brace*.16+.14*wind;
    if(cape){
      cape.rotation.z=-.12+.09*Math.sin(time*6)+.38*wind-.58*hit;
      cape.scale.x=1+.38*wind+.19*hit;
      cape.scale.y=1+.12*wind-.16*hit;
    }
    legs.forEach((leg,i)=>leg.rotation.z=(i ? 1 : -1)*(walk*.39+hit*.33+fall*.28)-(vampire ? .18 : 0));
    const draw=smooth(t,0,impact-.14)*(1-smooth(t,impact+.02,impact+.34));
    const x=bow ? 12+3*draw-2*hit : 9-(heavy?12:8)*wind+7*hit-4*brace;
    const y=bow ? 19+9*draw : 17+(heavy?13:10)*wind+3*hit+4*brace;
    weapon.position.set(x/22,y/22,.08);
    if(!vampire && !bow) weapon.rotation.z=-.47+.12*walk+(heavy ? 1.65 : .82)*wind-(heavy ? 1.47 : .99)*hit+.5*brace+fall;
    if(knight)weapon.material.color.setRGB(1,1,1);
    if(enemy.charging){
      body.rotation.z+=.18*wind-.24*hit;
      body.position.y-=.18*wind+.1*hit;
      weapon.rotation.z-=.44*wind;
      weapon.material.color.setRGB(1+.9*wind,1-.42*wind,1-.4*wind);
    }
    arm.rotation.z=Math.atan2(y-19,x)+(vampire ? Math.PI/2 : 0);
    if(vampire) arm.scale.y=Math.hypot(x,y-19)/8;
    else arm.scale.x=Math.hypot(x,y-19)/5;
    if(shaft && fingers) {
      // Hold the bow level through release. Match the nock, string and
      // drawing hand instead of dipping the arrow as the string springs.
      const tension=draw*(1-smooth(t,impact-.032,impact+.042));
      const pull=11*tension;
      fingers.position.set((x-5-11*draw)/22,y/22,.1);
      shaft.visible=t>=0 && t<impact;
      shaft.position.set((x+3-pull)/22,y/22,.09);
      strings.forEach((s,i)=>{
        s.position.set((x-5)/22,(y+(i ? 11 : -11))/22,.07);
        s.rotation.z=Math.atan2(i ? -11 : 11,-pull);
        s.scale.x=Math.hypot(pull,11)/11;
      });
    }
    if(!enemy.hearts) topple(group,enemy,.8,.39);
    for(const material of materials) material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
