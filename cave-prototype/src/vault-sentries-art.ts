import type {PatrolMonster} from './patrol-monster.ts';
import type {BossIntro} from './boss-intro.ts';
import {pixelRig} from './forest-enemies.ts';
import {ART_PIXELS as px} from './render-scale.ts';

const ink={
  k:'#090615',d:'#1d132b',p:'#382644',m:'#5d4468',s:'#938199',
  v:'#c1bbd5',w:'#fffbeb',b:'#663825',o:'#bb732f',g:'#f0b848',y:'#ffed93',
  r:'#570c2a',c:'#9f0e2d',a:'#ea283b',l:'#ff9d67',
  n:'#0e3748',t:'#176769',i:'#26b1a3',h:'#82fff0'
};
const plume=[
 '........kkkkkkkkk',
 '......kkccaaaaccckk',
 '....kkcaaaackkkkkkk',
 '...kcaaccccaaackk.......kkkk',
 '..kcaccraaaaccaaak....kkccckk',
 '.kcacrrrcccrrrccaakkkkaackkkck',
 '.kacrrkkkkkccrrccaaaaccck...kk',
 'kccrkk.....kkcrrccccrrkk',
 'kcrk.........kkkrrrrkk',
 'krk.............kkkk',
 'kk'
];
const helm=[
 '.....kk..kkkkkk',
 '....kvkkksssmmpkk',
 '...kwskvvmppppmpk',
 '..kwsmsspppkgygmpk',
 '.kvmsppkkogybbbgpk',
 'kwvkkogyyobkgogopk',
 'kgyyybkkkkksbgbmpk',
 '.kkkkkaklkkvpmppk',
 '...kakkkakvmpddk',
 '...krkkkksmpdkk',
 '....kskksmpdk',
 '.....kvvmpdk',
 '......ksmdk',
 '.......kkk'
];
const bellHelm=[
 '........kkkkk',
 '.......kgyggok',
 '......kyokkkbok',
 '......kgokkkbok',
 '.......kogoook',
 '.......kkgygkk',
 '.....kkgyyyggokk',
 '....kyyygogggoobk',
 '...kgobbbggbbbbbkk',
 '...kggygogygoopbok',
 '...kgogbkgygkbopbk',
 '...kyogppbgbpkoobk',
 '..kggkgobogbokpgobk',
 '..kygobygogygobogbk',
 '.kgyyyyyygggggooobok',
 'kyygggoooooobbbbbbbbk',
 'kbbkkkkkkkkkkkdddkkk',
 '.kkkkihkkkhikkpmpk',
 '...kkiikkktkksmpk',
 '....kkkkkkkssmpk',
 '.....kpppmsmpdk',
 '......kkpppdkk',
 '........kkkk'
];
const leg=[
 '...kkkkkk',
 '..ksvsmmpk',
 '.kvmpddppk',
 'kwvsmmmpdk',
 'ksmpppddk',
 '.kssmpdk',
 '..kvmpdk',
 '..ksmpdk',
 '..ksppdk',
 '.kvssmpk',
 '.ksmdddk',
 '..kppmpk',
 '.kvsmmpkk',
 'kwsmppdpk',
 'kdddddddk',
 'kkkkkkkkk'
];
const pauldron=[
 '....kkkkkk',
 '...ksvvssmkk',
 '..kwspmmmppk',
 '.kvsmpbggbppk',
 'kwmppogbogbpk',
 'kspppoogooppk',
 'kvmmpppbppmmk',
 'kwvvvssmsvvsk',
 '.kkkssvvvskk',
 '...kpppppdk',
 '...ksmmsvsk',
 '...kvvspmpk',
 '....kpsmpdk',
 '.....kkkkk'
];
const coat=[
 '......kkkkkkkkkk',
 '...kkkgogssmpdggkkk',
 '..kvsmbygpddkogbmmmk',
 '..kssmpgisitttgpmppk',
 '..kpppnttihitnnpsmpk',
 '..kvsmpnitttitnppddk',
 '...ksmpntiittnppssk',
 '...kpppnttogtnpmppk',
 '....kmpnitgtnnmpdk',
 '....kppnntgtnpdddk',
 '....kbbboogygoobok',
 '...kgogbbogggbbbgbk',
 '...kmpntttogottndpk',
 '..kppnniittgtttnppdk',
 '.ksmnttigtogogtntppk',
 '.kpnittiggygggtntndk',
 'kdnitnntitogottntnndk',
 'knttnkntitogottntkntk',
 'kntnk.knttgggtnnnk.knk',
 'knnk..knttogotnnk...kk',
 'kk....knttggotnk',
 '.......kntogtnnk',
 '.......knntgtnk',
 '........knntnk',
 '.........kknk',
 '...........k'
];
const cuirass=[
 '.....kkkkkkkk',
 '...kkccaaaccckk',
 '..kacrrrccrrrcak',
 '.karrrcccraaccark',
 '.kccaaacrrrkkkccrkk',
 '..kccrrrkkpsmpkkrrckk',
 '...krrkkssmpddkkkrrcck',
 '...kvvvmppbopdk.krraackkk',
 '...ksmppmbgpdk..krrrccaccakk',
 '...kvvmppogpdk...kkrrkkrrrcck',
 '....ksppbgpdk......krk.kkrrrck',
 '....kppbgpddk.......kk...krkkk',
 '....kobgygobk.............kk',
 '...kgogbbogogk',
 '..ksmpbbgbrcrkk',
 '.kvsmbogppkrcack',
 'ksmpbggmpdkrrcack',
 'kogggpppdk.kkrrcck',
 '.kkmmmddk....krkrrk',
 '...kkkkk......kk.kk'
];
const lance=[
 '..........................kkk',
 '.........................kygk',
 '....................kkk.kgyok',
 '.............kkkkkkkgygkgggbk',
 '......kkkkkkkvvvsssgobogobgbkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
 'kkkkkkwwwwwwwwwwwvvygggggggokssmmpppppppppppppppppppppgogk',
 'ksssvvvvvvssssssmmmbobbbobgbkpppdddddddddddddddddddddbogok',
 '.kkkkkkkkkkkmmmmpppkggokbgobkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
 '............kkkkkkk.kkk.kbobk',
 '.........................kogk',
 '..........................kkk'
];
const hammer=[
 '......kkkkk',
 '.....kyygyok',
 '...kkgbogookk',
 '..kyygggggggok',
 '..kggbbygbbbbk',
 '..kogbpggppobk',
 '..kbpppgpppbbkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
 '..kygggygggggbyyyyygggggggggoggggggggggggggygok',
 '..kgbboygbbboboggoooooooobbbooooooooobbbbboogok',
 '..kobpbgopmpbkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
 '.kogyobgbbgyobk',
 '.kogboggggboobk',
 '.kgbpbgogbppobk',
 'kgyyyyyyyggggook',
 'kygggggoooooobok',
 'kbbbbbkkkkkkbbbk',
 '.kkkkkggyobkkkk',
 '......kgobk',
 '.......kkk'
];
const fist=[
 '..kkkkk',
 '.kvsvsmk',
 'kvsmmsmpk',
 'ksmpmppdk',
 'kmpdpdpdk',
 '.kddpddk',
 '..kkkkk'
];

export function sentryModel(kind:'bellHammer'|'lance'){
  const {group,body,materials,piece}=pixelRig(ink);
  const heavy=kind==='bellHammer';
  const boots=[-1,1].map(side=>{
    const foot=piece(leg,side*7,16,.01,4);
    foot.scale.x=-side;
    return foot;
  });
  const robe=piece(heavy?coat:cuirass,-10,34,.02);
  const plumeTop=heavy?null:piece(plume,-1,50,.025);
  const helmet=piece(heavy?bellHelm:helm,-11,heavy?52:43,.03);
  const sleeves=[-1,1].map(()=>piece([
    '..kkkkk',
    '.ksvvmpk',
    'kvsmmpdk',
    'ksmpppdk',
    '.kpdddk',
    'kvsvssmk',
    'kspmppdk',
    '.kpdddk',
    '.kmmppk',
    '.ksmppk',
    '.kppddk',
    '.ksmppk',
    '.kmpddk',
    '..kkkk'
  ],0,0,.038,4,7));
  const arms=[-1,1].map(side=>{
    const arm=piece(pauldron,side*(heavy?12:7),34,.04,6);
    arm.scale.x=side;
    return arm;
  });
  const weapon=piece(heavy?hammer:lance,0,0,.06,heavy?37:48,heavy?8:6);
  const gloves=[-1,1].map(side=>piece(fist,side*9,22,.07,4,3));
  for(const mat of materials)mat.transparent=true;
  const round=Math.round;
  return {group,update(m:PatrolMonster|null,_time:number,_acc:number,intro?:BossIntro){
    group.visible=!!m?.visible;
    if(!m || !group.visible)return;
    const t=m.attackTime,dt=t===null ? -Infinity : t-m.rules.windup;
    const wind=t===null?0:Math.min(1,t/m.rules.windup);
    const rest=m.opening && t!==null ? Math.min(1,(dt-m.rush-.18)*6,(m.attackDuration-t)*5) : 0;
    const thrust=dt>=0 && dt<m.rush+.18;
    const salute=intro?.pose ?? 0;
    const lean=round(thrust&&!heavy ? -5 : wind*2-3*rest);
    const bob=round(-4*rest-(thrust&&!heavy?3:0)+salute*2);
    group.position.set(m.x,m.y,.75);
    body.scale.x=-m.facing;
    body.position.y=-round(14*m.collapse)/px;
    const run=m.approaching ? Math.sin(m.stride*.24)*.68 :
      m.charging && dt>=0 && dt<m.rush ? Math.sin(m.stride*.19):0;
    for(const [i,boot] of boots.entries()){
      const side=i*2-1;
      boot.position.x=round(side*((heavy?9:6)+run*5))/px;
      boot.position.y=round(16+Math.max(0,side*run*4))/px;
    }
    robe.position.set((-10+lean)/px,(34+bob)/px,.02);
    helmet.position.set((-11+lean)/px,((heavy?52:43)+bob-round(rest*2))/px,.03);
    plumeTop?.position.set((-1+lean)/px,(50+bob-round(rest*2))/px,.025);
    // Hit heights match the low charge, high thrust and planted bell.
    const raise=heavy ? Math.min(1,wind*1.6,Math.max(0,-dt*7)):0;
    const strike=heavy && dt>=0 ? Math.max(0,Math.min(1,1.3-dt*1.5)):0;
    const offset=round(heavy ? -2*raise : thrust ? -4 : wind*6);
    const height=round(heavy ? 22+32*raise-11*strike+salute*7 :
      thrust ? (m.charging?19:33) : 22+salute*8+wind*(m.charging?-3:11)-rest*(m.charging?4:17));
    weapon.position.set(offset/px,height/px,.06);
    for(const [i,glove] of gloves.entries()){
      const side=i*2-1;
      const x=side*(heavy?11:8)+offset;
      glove.position.set(x/px,height/px,.07);
      const shoulder=round((side*(heavy?12:7)+lean+x)/2);
      const armY=round(34+bob+(height-22)*.25);
      arms[i].position.set(shoulder/px,armY/px,.04);
      sleeves[i].position.set(round((x+shoulder)/2)/px,round((height+armY-4)/2)/px,.038);
    }
    for(const mat of materials){
      mat.opacity=1-m.fade;
      mat.color.setScalar(1+2*m.hitFlash+.65*m.blockFlash+salute*.38);
    }
  }};
}
