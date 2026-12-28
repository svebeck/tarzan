import type {PatrolMonster} from './patrol-monster.ts';
import type {BossIntro} from './boss-intro.ts';
import {pixelRig} from './forest-enemies.ts';
import {ART_PIXELS as px} from './render-scale.ts';

const brass={
  k:'#100b1b',d:'#25162a',b:'#46283c',m:'#714358',v:'#a26270',p:'#d88b83',
  r:'#65361f',o:'#ac602b',g:'#e19538',y:'#ffce62',h:'#fff1ad',
  n:'#410e25',c:'#800d29',s:'#bd1834',l:'#f24744',
  a:'#0d6678',t:'#19d4b5',i:'#92fff0',w:'#eefffa'
};

const tower=[
 '.............kkk',
 '............kgygk',
 '...........kkgygkk',
 '...........kyhhygk',
 '...........krggork',
 '.........k.kkhykkk.k',
 '........kykogyhyookgk',
 '........khyygggggoook',
 '.....kk.kygkkyykogbrk..k',
 '....kygkkgkkkgokkgbdk.kyk',
 '....krgkkgkkkgokkgbbk.kyok',
 '....kyokhykkkgkkkgbbkygggk',
 '....kyokhyyggyggoggggygrok',
 '..kkgyyggogggoooorrbbddbrk',
 '.kyyogbkygkbmbdbbbkmbddbgk',
 'krggmbbgyogkbmbbbbkygyyyggk',
 '.kyobbgyyyogkbbbkyygggoooork',
 '.kgorgykkkyogkbkyokkogkddkk',
 '.kgogykdddkyooggyokkogkdk',
 '.kgogkdddddkorogyokkogkk',
 '.kgokkkkkkkkgoogyokkogk',
 '.kgokktkktikgoogygyyygk',
 '.krokktkktikgkrgggorork',
 '..krkkkkkkkkokrrrkkkkk',
 '...kkkkkkkkkkkkkk'
];
const cape=[
 '.............kkkkkkkkkkkkkk',
 '..........kkkccssssssllllsskk',
 '........kkccssscssssssssssccckk',
 '......kkcccsccsscccccccsssscccckk',
 '.....kccnnccssccnnnnnncccssssccnkkk',
 '....kccnnccsccnnnnnnnnncccssssscccnkk',
 '...kccnnccsccnnnnnnnnnnncccsssssssscnk',
 '..kccnnccssccnnnnnnnnnnncccccsssscscnk',
 '..kcnnncscnnnnnnnnnnnnnnnccncccssccsck',
 '.kcnnnccscnnnnnnnnnnnnnnnccnnccssccscck',
 '.knnnnccsnnnnnnnnnnnnnnnnncnnnccssccsck',
 '.knnnccsnnnnnnnnnnnnnnnnnnccnnnccsccsck',
 'kcnnnccsnnnnnnnnnnnnnnnnnnccnnnnccscscck',
 'kcnnccsnnnnnnnnnnnnnnnnnnnncnnnnccsccsck',
 'knnnccsnnnnnnnnnnnnnnnnnnnnccnnnnccscsck',
 'knnccsnnnnnnnnnnnnnnnnnnnnnccnnnnncccsck',
 'knnccsnnnnnnnnnnnnnnnnnnnnnncnnnnncccscck',
 'knccsnnnnnnnnnnnnnnnnnnnnnnnccnnnnnccssck',
 'knccsnnnnnnnnnnnnnnnnnnnnnnnccnnnnnccssck',
 'kccsnnnnnnnnnnnnnnnnnnnnnnnnccnnnnnccssck',
 'kccnnnnnnnnnnnnnnnnnnnnnnnnnncnnnnnccsscck',
 'kccnnnnnnnnnnnnnnnnnnnnnnnnnnccnnncccsscck',
 'kcnnnnnnnnnnnnnnnnnnnnnnnnnnnccnnnccncscck',
 'knnnnnnkkknnnnnnnnnnnnnnnnnnnncnnncsncscsck',
 'knnnnkk...knnnnnnnnnnnnnnnnnnnccnccsncscsck',
 'knnkk......knnnnnnnnnnnnnnnnnnccnccsncscscck',
 'knk.........knnnnnnnnnnnnnnnnnncccsnccscnsck',
 'kk...........knnnnnnnnnnnnnnnnncccsnccscnscck',
 '.............knnnnnknnnnnnnnnnnccsnccsscnncck',
 '..............knnnk.knnnnnnnnnnncsnccsscnncsck',
 '..............knnk...knnnnnnnnnnccncssscnncssck',
 '...............kk.....knnnnnnnnncnccssscnncsscck',
 '.......................kknnnnnnncncsscsscccssccsk',
 '.........................kknnnnnccssccssccsscccsck',
 '...........................kknnncssccsscsccsccncsck',
 '.............................knncsscossccsccogcncck',
 '..............................kncgggogggcscogogccsck',
 '...............................kkoorrrroggggoooggosck',
 '.................................kkknnnnrrroorrrooggok',
 '....................................kkknnnnnnkkkkrrook',
 '.......................................kkkkkk....kkkkk'
];
const boot=[
 '.....kkkkkkkkk',
 '...kkmbbvvvbmbk',
 '..kbmmvvmmmmbbk',
 '..kbbmmmbbggbbdk',
 '.kygkkbbggyoggbk',
 '.kgyyggggrrroogk',
 '.korgoogrrbbbbrk',
 '..kygorkkbbmbbk',
 '..kygogkkbmmbbk',
 '..kogoorkkbgork',
 '...kkrrrogoork',
 '....kbbkkrrrk',
 '....kmbbmbbdk',
 '...kgokbbmbbk',
 '..khygggoobbbk',
 '..koorkgggggok',
 '..kkbvkkroork',
 '.kmmvvvmmbddkk',
 'kmmvmmmbbggbdk',
 'kvvmmbbbbogbdk',
 'kyyygggggggook',
 'khhyygggoorrok',
 'kkkkkkkkkkkkkk'
];
const coat=[
 '.........kkkkkkkkkkkkkkkkk',
 '.....kkkkmmmbbbdddbbbvvmmkk',
 '...kkvmmmbbdddddddkkbbvvmmbkk',
 '..kvmmmbbggoooooggggokbbvmmmbk',
 '.kmbbbbggggggggggyggggokbbvvmbk',
 'kbbbbbgygkkkdddddkkkkgyobbbmmmbk',
 'kbbbgyygkdbmmmmmmmbbdkygokbbmbbk',
 'kkbgyyokbbmmvvvvmmmbbdkgookddbbk',
 'kbgogokbbvmvmmmbbbmbbdkkroogdbbk',
 'kbgookbmvmbbddddddbbmbbkkgogkdbk',
 'kdggkbmmbbddddddddddbbbkkroggddk',
 'kbgokbbdddbbbbbbbbbbbddkkrgogbdk',
 'krgggbdddbmmmmmmmmmbbdkkrogogbbk',
 'kggoorrkkdbbmmbbbbbdkkkgggorkmbk',
 'kroggggooorrkkkkkkkrrogggorrrbbk',
 'krrrrooogggooooooogggooorrrogook',
 'kyyyggrrrooogggoooorrrrogggyyyyk',
 'kgggookkrrggggggggggookkkroogggk',
 '.kkkbbbggggggggggggggooobbkkkkk',
 '..kbmmmykkrrrnnrrrkkkygmbbmmmk',
 '..kmvmbgkcsssssssccnkgyobvmmmbk',
 '.kmmmbgokcssscsssccnkkggyobmbbk',
 '.kbmbyrkkcssscsssccnnkkogggobbbk',
 'kgggyyk.kccsscsssccnk.krrroggggk',
 'krrrork.kccsscsscccnk..kkkrrrrok',
 'kkkkkk...kncscssccnk......kkkkk',
 '.........knccsscccnk',
 '..........kncssccnk',
 '..........kncsccnk',
 '...........kcccnk',
 '...........kogook',
 '............krgk',
 '.............kk'
];
const mantle=[
 '..............................kkkkkkk',
 '...........................kkkccsssssk',
 '.......................kkkkccssssscck',
 '.................kkkkkkcccsssscccnnk',
 '...kkkkkk.....kkkcccssssssscccnnnkk',
 '..kccsssskkkkkccssssscccccnnnnkkk',
 '.kscccsssscsssssccccccnnkkkggk',
 '.kssccncccccccccnnnnkkkggggok',
 'ksccsscccccnnccnnkkkggrrrrkk',
 'kcnccsssssssccnkkkggrkkkkk',
 'knncscssccccnnkkrogkk',
 'kccsscccnkkkkrrookk',
 'kssccnnkk...krrkk',
 'kscncck......kk',
 'kcncck',
 'kncnk',
 '.knk',
 '..k'
];
const shoulder=[
 '.......kkk.kkk.kkk',
 '......kyykkyygkygok',
 '......kyyyhyyggyggk',
 '....kkgygggoooooggok',
 '...kyygooorrrooooorgk',
 '...kggorogyyyyggggoork',
 '.kkgooggyhhhyyggygggrok',
 'kyyogyyyhhykkggkyyygoork',
 'kggyhhyyykkrokkrrroggoork',
 'kggyygkkkggyyyygggooorrrok',
 'kgookkogyhhyyggggyyyyggook',
 'kykkogyhyggggooooorroogook',
 '.kroggyggookkknnnnnnkkkrrk',
 '..kggoookknccssccncccnkkk',
 '..krrkkkogncccssscccssck',
 '...kk..kogogcccscscccscck',
 '........koggogcggcssccscck',
 '.........kroogggogcsccogcck',
 '..........kkkroogggccgogcck',
 '.............kkkroogggoggck',
 '................kkkrooooggk',
 '...................kkkkkrok',
 '........................kk'
];
const fist=[
 '......kkkkkkkk',
 '....kkggyyyyygkk',
 '...kgggoroorrgggk',
 '..kgyorvvmmmbbrok',
 '.kgykmvvmmbbmbbkk',
 '.kgkvgyvmmmbbmbbk',
 'kkokbovmmmmbbbbbk',
 'kvbkkbbmmmbbggbbk',
 'kbmmbkkggoorogggk',
 'kbbmmbbkkkkkkroogk',
 '.kbddkbmmbmmkkkrk',
 '..kkkmbbdkmbbdbkk',
 '....kbbdkbbdkbdk',
 '.....kkkbddkbdk',
 '........kkkkkk'
];
const grip=[
 '.....kkkkkkkk',
 '..kkkmmvmbbmbkk',
 '.koggvmmbkbbmgok',
 'kggrkbbbdkddkkggk',
 'kgokkkkkkkkbbbkgk',
 'kggkmvmmkmbbdkgok',
 'kgrkbbbdkbbddkgok',
 '.kokkkkkkkkkkgok',
 '.kggkvmmkmbdkgok',
 '..kokbbdkddkkgk',
 '...kkddkkdkkok',
 '.....kkkkkkk'
];
const lock=[
 '.........kkkkkkk',
 '......kkkogyyyygkkk',
 '....kkgyykyhhygkgggkk',
 '...kyhygokyggggkroyggk',
 '..kyygorrkoogorkkrogogk',
 '.kyyorkgggkkkkkgggkroggk',
 '.kgorkyhyyggggggyyykkogk',
 'kgorkoyygoooooogoyygokrok',
 'kgokkggygooogoogoogggkkok',
 'kkkrooggoggyyygggogggrkkk',
 'kgyygkgoggyyyyyyggogkyygk',
 'kyhyokgggyyyyyyyygggkyyok',
 'kyggokogggyyyyyyggggkgook',
 'krrrrokggggyyyygggggkrrrk',
 'kkkorroggoooggggooogrrokk',
 'kgorkryygooogggoooyyorkok',
 '.kgorkgggggoooooggggkrok',
 '.kggorkroggggggggorkroogk',
 '..kgygokkrrkkkrrrkkroggk',
 '...kgggoogyhygggoooggok',
 '....kkroogygggoogoorkk',
 '......kkkrooggoorkkk',
 '.........kkkkkkkk'
];
const keyhole=[
 '...kkkk...',
 '..kaaaak..',
 '.kattttak.',
 'katiiiitatk',
 'katiwwitatk',
 'katiiiitatk',
 '.kattittak',
 '..kkttkk..',
 '...kttk...',
 '..kattiak.',
 '..kattitk.',
 '.kattittak',
 '.ktttttttk',
 '.kkkkkkkkk'
];
// The same foundry stamp is set into the central pier of the royal stair.
export function lockStamp(){
  const {group,piece}=pixelRig(brass);
  const plate=piece(lock,0,11,0,12);
  const rune=piece(keyhole,0,7,.01,5);
  return {group,light(on:boolean){
    plate.material.color.setScalar(on ? .88 : .43);
    rune.material.color.setScalar(on ? 1.15 : .15);
  }};
}

const handle=[
 '.......kkkkkkk',
 '.....kkyyyhyygkk',
 '...kkyyookgygkggkk',
 '..kyygorrkroogroogk',
 '.kygorkkkkkkkkkrogok',
 '.kgork.........krogk',
 '.kgok...........krok',
 'kyyggk.........kygggk',
 'kyhygk.........kyhgok',
 'kggggk.........kggoogk',
 '.krok...........krok',
 '.kgork.........krogk',
 '..kygorkkkkkkkrogok',
 '...kyygrogyygooggk',
 '....kkyyygyhgyykk',
 '......kkkgygkkk',
 '........kgygk',
 '.......kyhyygk',
 '.......kgggook',
 '........kgyok'
];
const bit=[
 'kkkkkkkkkgyok',
 'kyhhyyyyygyok',
 'kyygggggggyok',
 'kggoggggogyok',
 'kkkkooggogyok',
 '....kkkgogyok',
 '......kgogyok',
 'kkkkkkkgogyok',
 'kyhyyyygogyok',
 'kyggogggogyok',
 'kgggogggogyok',
 'kkkkroogogyok',
 '....kkkgogyok',
 '......kgogyok',
 'kkkkkkkgogyok',
 'kyhyyyygogyok',
 'kyggggggogyok',
 'kgggooooogyok',
 'kkkkkkkkkgyok',
 '........kgygok',
 '.......kyhhyggk',
 '.......kgggoork',
 '........kkkkkk'
];
// Spectral copies share one rigid silhouette. A quarter turn keeps the teeth square.
const ward=[
 '....kkkkkk',
 '..kkaaiiaakk',
 '.kaittttttiak',
 '.kitakkkkktik',
 'kitak.....katk',
 'kitk.......ktk',
 'kitak.....katk',
 '.kittkkkkkttk',
 '.kaaiiitiiitk',
 '..kkaatwtaak',
 '....kattiak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 '.....kitak',
 'kkkkkkitak',
 'kwiittiitk',
 'ktttttttak',
 'kkkkakitak',
 '...kakitak',
 'kkkkakitak',
 'kwiittitak',
 'ktttttitak',
 'kkkkkkitak',
 '.....kkkkk'
];

export function locksmithModel(){
  const {group,body,materials,piece}=pixelRig(brass);
  piece(cape,-17,42,.01);
  const legs=[-1,1].map(side=>{
    const foot=piece(boot,side*12,23,.02,7);
    foot.scale.x=-side;
    return foot;
  });
  const back=piece(shoulder,-11,52,.025);
  back.scale.x=-1;
  const chest=piece(coat,-16,46,.03);
  const head=piece(tower,-14,74,.04);
  const scarf=piece(mantle,-16,57,.05);
  const guard=piece(shoulder,7,56,.06);
  const hand=piece(fist,15,37,.055);
  const plate=piece(lock,-4,36,.07,12);
  const core=piece(keyhole,-4,32,.08,5);
  const bow=piece(handle,-27,69,.09,10);
  const shaft=piece(Array(26).fill('kgyok'),-27,49,.09,2);
  const teeth=piece(bit,-27,23,.09,10);
  const inlay=piece(['..iii..','.itwti.','itwwwti','itwwwti','.itwti.','..iii..'],-27,62,.095,3,3);
  const knuckles=piece(grip,-27,43,.1,8);
  const wrist=piece(fist,-20,42,.045,7);
  const skin=materials.slice();
  for(const mat of skin)mat.transparent=true;
  const key=piece(ward,0,0,.2,7,19);
  group.add(key);
  return {group,update(m:PatrolMonster|null,time:number,_acc:number,intro?:BossIntro){
    const b=m?.guardian;
    group.visible=!!m?.visible && b?.kind==='locksmith' && (b.active || !!intro);
    if(!m || b?.kind!=='locksmith' || !group.visible)return;
    const rise=intro?.landing ?? 1;
    group.position.set(m.x,m.y,.74);
    body.scale.x=-m.facing;
    body.position.y=Math.round(-m.collapse*22)/px;
    const t=b.progress;
    const heave=intro ? intro.pose : b.phase==='mark'?t : b.phase==='drop'?1-t*t :
      b.phase==='draw'?Math.min(1,t*1.25)*(1-Math.max(0,(t-.88)/.12)) : 0;
    const lift=Math.round(13*heave);
    const rest=b.open?Math.min(1,b.age*5):0;
    const bob=Math.round(Math.sin(time*3)*1.1-5*rest-9*(1-rise));
    for(const leg of legs)leg.position.y=(23+Math.min(0,Math.round(bob*.33)))/px;
    head.position.y=(76+bob-Math.round(2*rest))/px;
    scarf.position.y=(57+bob)/px;
    chest.position.y=(46+bob)/px;
    guard.position.y=(56+bob+Math.round(4*heave))/px;
    back.position.y=(52+bob+Math.round(5*heave))/px;
    hand.position.y=(37+bob+Math.round(7*heave))/px;
    plate.position.y=(36+Math.max(0,bob))/px;
    core.visible=b.open && !!m.hearts;
    inlay.visible=b.phase==='draw' || b.casting;
    inlay.position.y=(61+lift)/px;
    bow.position.y=(69+lift)/px;
    shaft.position.y=(49+lift)/px;
    teeth.position.y=(23+lift)/px;
    knuckles.position.y=(43+lift)/px;
    wrist.position.y=(42+Math.round(lift*.66))/px;
    for(const mat of skin){
      mat.opacity=(1-m.fade)*(.25+.75*rise);
      mat.color.setScalar(1+m.hitFlash*2.7+m.blockFlash*.65);
    }
    core.material.color.setScalar(1.2+.22*Math.sin(time*10));
    const s=b.shots[0];
    key.visible=!!s && !!m.hearts && !intro;
    if(!key.visible)return;
    key.position.x=Math.round((s.x-m.x)*px)/px;
    key.position.y=Math.round(s.y*px)/px;
    key.rotation.z=b.casting ? (b.phase==='recall'?-1:1)*m.facing*Math.PI/2 : 0;
    key.material.color.setScalar(b.phase==='mark' ? .85+t : b.phase==='strike' ? 1-t*.7 : 1.15);
  }};
}
