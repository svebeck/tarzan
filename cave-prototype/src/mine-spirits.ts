import {MathUtils} from 'three';
import type {BossIntro} from './boss-intro.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import {deathFinish,topple} from './death-art.ts';
import {pixelLayers,recolor} from './pixel-sheet.ts';
import {pixelRig} from './forest-enemies.ts';
import {FUSE} from './captain.ts';
import {dreamerEye,dreamerPivot,spiritPose} from './guardian-attacks.ts';

// Hand-plotted at 22 px/tile from concepts/emberdeep/goldshaft-guardians.png.
// The three spirits share the ragged mantle and a joint at each wrist.
const copper={
  k:'#100b1b',n:'#291226',d:'#502133',b:'#8e4132',c:'#c96a36',h:'#faac58',w:'#fff4b1',
  a:'#a5381b',e:'#ff901c',l:'#ffed46',s:'#6d3e48',p:'#d8a171',m:'#f5d69c'
};
const verdigris={...copper,d:'#173640',b:'#19605b',c:'#29957a',h:'#71d393',
  a:'#497e1a',e:'#96cd17',l:'#efff40',w:'#ffffbc',s:'#2e4b54',p:'#509677',m:'#80c48c',v:'#392037',u:'#63364b',r:'#945965',z:'#be7a7f'};
const velvet={...copper,d:'#371835',b:'#69305a',c:'#9a4c85',h:'#d484b9',
  a:'#88267c',e:'#de4add',l:'#ff9df4',w:'#ffebff'};
const mantle=[
  '..............kkkkkkkkkk',
  '...........kkkchhhhccbcckk',
  '........kkkchhccbbbdnbbbdbkk',
  '......kkbhhccbbddnddnndbddbdk',
  '.....kbhccbbbdndndbcnnddbdddnk',
  '....kbhcbbdnnddndbcnndnnnddnnk',
  '...kbcbbnnddbbndbccndnnddddnkk',
  '..kbbddndbbcbndbccndnddbbdnkk',
  '.kdbndbbccbbndbccbnddbbbdnkk',
  'kdnnbcccbbdndbccbdndbcbndnnk',
  'kkdbbbbdnnddcbcbnndbcbndndnk',
  '.kdbddnnddbcbcbnddbbdndnddnk',
  'kdddnnddbcbbbdnddbbdndndbdnk',
  'kdnnddbcbdbdnnddbbdndndbbdnk',
  'knndbbbdnbdnnddbbdndndbbbdnk',
  '.kdbbdnnbdnnddbbdndndbcbdnk',
  '.kdbndnbdnndbbbdndndbcbddnk',
  'kdbndnbdnndbbbndnddbcbndnnk',
  'kdnndbdnndbbbndnddbcbndndnk',
  'knndbdnndbbbndnddbcbndndbdnk',
  'kndbdnndbbbndnddbcbdnddbbdnk',
  'kdbdnndbbbndnddbcbdnddbbbdnk',
  'kdnndbbbdndnddbcbdnddbbbndnk',
  'knndbdbndndnbcbbdnndbbdndnk',
  'kndbndndndnbcbndnndbdndnnk',
  '.kdndndndnbbdnkknnddnknnk',
  '.kndnknndbdnk...kndnk..kk',
  '..kk..knddnk.....knk',
  '.......knk........k'
];
const hood=[
  '....kkkkkk',
  '..kkbhhhcckk',
  '.kcbddbbcccbkk',
  'kbbkkkdddbchhck',
  'kkk...kbbbcbbbhk',
  '.....kbhhccbbbdkk',
  '.....kkdbbbbchhcbk',
  '......kkdhhhhccbbdk',
  '......kbbcccbdddbdk',
  '.....kccbbdddhhhccbk',
  '.....kddhhhhhccbbbbk',
  '.....kbbbbbdddbbbddkk',
  '......kddbhhhhmhhccbbbdk',
  '.....kbhhhcccbdbbcchhhcbk',
  '....kcbcbddddddddbbbccbhck',
  '....kbbdnbbbcccchhhbbddbbk',
  '...kddbcchhhhccccbbchhccbbk',
  '..kbchhccbbddnnnnnnndbcchcbk',
  '.kchcbbddnnnkkkkkkkkknndbccbk',
  'kbbddnnnkkkkkkkkkkkaakkknddbk',
  'kddnnkkknkkkkkkkkkaeeakkkknnk',
  '.knkkknndnkkkkkkkaelleakkkk',
  '..kdbbnddnkkkkkkkaewwlakkk',
  '..kbbndbdnkkkkkkkaewwlakkk',
  '.kbbndbbdnkkkkkkkkaeeakkdk',
  '.kdnkdbnddnkkkkkkkkaakkdbk',
  '.knk.kdnnbdnkkkkkkkkkndbk',
  '..k..knk.dbbdnkkkkkknddk',
  '......k..kddbbdnnnnndnk',
  '..........knndbbbbbdnk',
  '............kknnnnnkk',
  '..............kkkkk'
];
const bell=[
'......................kkkkkk',
'....................kkpmmmmpkk',
'...................kpmppssppmkk',
'..................ksppskkkksppk',
'..................kppsks..ksmpk',
'..................kppsks..ksmpk',
'................kkksspskkkkppskk',
'.............kkksppmmmmmmmmmmpppkk',
'...........kkppmmmppppssppppmmmmppkk',
'..........ksmmppssnnnsssssspppsppmmpk',
'.........ksppsspppppmmmmmmmpkspppppmpk',
'........kspnssppsssppppppppsklkspssspmk',
'.......kspsssppssnnnssppppskekpspppspmk',
'.......kpsnsspsnsspppsspppkskpsssppsspk',
'......ksssnsspsnspssspsspppkekpssspppmpk',
'......kspsnsspspssppppsspppkslkpppsspmpk',
'.....kpsssnsspspsppmpppsppklekpssppspmmpk',
'.....kpsnsnsspsnsppmpssppkekpppsspssppmpk',
'.....kpsnnnsspsnsspppsspppkkekppppssppmpk',
'.....kssnnnsspssnnssnsspppsklkssssssppmpk',
'....kpssnnnsnssppsnnnsspppskekppssssppmpk',
'....kssnnnnnsspppppspppppskekppppsssppmpk',
'....ksnnnnnssppmmmmppppppskekpppssspmpmpk',
'....ksnnnnsspmpppsssspmpskekpsspppmpmppmpk',
'...kpsnnsspppsssnnnsssssskelkpspppssspsmpk',
'...kpsnssppssnnsspppppppskkekppssssspppmmk',
'...kpsssppssnsspppmmpppppskelkpssspppmmpppk',
'...kpssspssnspppmppppppppskelekpspppmppspmk',
'..ksppsspsnspmppppssssspkkelekssspppppsppmk',
'..kpssspsnnspmpsssnnssssklelkpsppppppssppmmk',
'..kpsspsnnsspppsnssssssklekpppppppssssssppmk',
'.kppsspssnnssppssssspppskekppppsssssssspppmk',
'.kpssppsssspppsssspppppskekppssssssssppppmmmk',
'kpssppssppppppppppppppskekpsssppppppmpppppsmk',
'ksppppppppppppppsssspskekpppppppppppppppsspmk',
'kssppppppppssssspppppskekpppppppppppppppppmmpk',
'kssppppppsssspppppppskekpppppppppppppppppppmpk',
'kpssssssspppppppppppskekpppppppppppppssspppmpk',
'kppppppppppppppppppskekpppppppppppppppppppmmpk',
'kpppppppppppppppppskekpppppppppppppppppppppmpk',
'kppppppppppppppppskekppppppppppppppppppppppmpk'
];
// Ragged strips reach the floor even as the shade rises to strike.
const shroud=[
'...........kkk........kkk',
'.........kkcbkk......kbbk',
'........kbbcbdbkk..kkbcbk',
'.......kbbbcbbdbkkkdbcbbbk',
'.......kdbbcbdbdbbdbcbbbbk',
'......kdbbcbdbdnbbdbcbdbbk',
'.....kdbbcbdbdndbdbcbddbdk',
'....kdbbcbdbdndbdbcbddbdnk',
'...kdbbcbdbdndbdbcbddbddnk',
'...kdbcbdbdddbdbcbddbbdnk',
'..kdbcbdbdddbdbcbddbbddnk',
'..kdbcbndddbddbcbddbbbdnk',
'.kdbcbndddbddbcbddbbbdnk',
'.kdbcndddbddbcbddbbbdndk',
'kdbbndnnbddbcbdndbbdnddk',
'kdbndnnbndbcbdndbbdndbdk',
'kdnknnbndbcbdndbbdndbbdk',
'knk.knndbcbdnnbbdndbbbdk',
'kk.knddbcbdnknbdndbcbbdk',
'...kndbcbdnkkndndbcbbbdk',
'..kndbcbdnk.knndbcbbdbdk',
'..kndcbddk..kndbcbbddbdk',
'.kndcbbdk..kndbcbbddndbdk',
'kndcbbdk..kndbcbddndndbbk',
'kndbbdk..kndbcbddnk.kndbdk',
'kndbdk..kndbcbbdnk...kndbdk',
'knddk..kndbcbdnnk....kndbdk',
'knkk..kndbcbddnk......kndbdk',
'kk...kndbbcbdnk........kndbdk',
'....kndbbcbdnk..........kndbdk',
'...kndbbbdnnk............kndddkk',
'..kndbbbdnk...............knddddkk',
'kkndbbddnk.................kkkddddk',
'nnnnnnnkk.....................kkkkkk'
];
const key=[
'..pm','..sp','..pm','..sp','..pm','..sp','.kmmkk','kspppmk','kpskspk',
'kpskspk','kspppmk','.kkppk','..kpmk','..kpmk','..kpmpk','..kpsk','..kpmpk','...kkk'
];
const dreamer=[
  '.kkkkk',
  '..khhhckkkk',
  '...kbccchhhkkk......kkkk',
  '....kdbcbbbcchkkk.kkhhk',
  '.....kdbchcbbbcchkhcck',
  '.....kndbbchcbbbcccbk',
  '....kknddbbchhccbbbk',
  '..kkchhccbbdbchhckkkkkkkkk',
  'kkcccbbchhccbbkkkchhhhhhhckkk',
  '..kkbbbbbcckkkchhcchcchhhhhhckk',
  '....kdbbbkkbchhbcccchchccchhhhck',
  '....knddkdbbcbbhbbchcbccccchhhcck',
  '...kbbdkdbbcbccbcccbcccbbbbcchcck',
  '..kchbkdnbcbcbccbbccbbbbbkkbbbccck',
  '.kccbdkndbbbcbbbcbbcbbkkkaakkkbbck',
  'kcbddkndbbbdbbcccbbdkkaaeeeeeakbck',
  'kkkddkndbbdbbcbbbddkaeellllleakbck',
  '...knkndbdbbbbddnnkaelllwwwlleakck',
  '....kknddbbbddnnddkaellwwwwwleakbk',
  '.....knnddddnnddbbkaellwwwwwleakbk',
  '......knnnnnddbccckaelllwwwlleakbk',
  '.......kknnddbbbcbbkaeellllleakbdk',
  '.........kndbbbcbccckaeeeeeeakbbdk',
  '..........kndbbchhhcckkkaakkbcbdk',
  '...........kndbcbbcccccbkkbccbdk',
  '............kndbcbddbbbhccbdbdk',
  '.............kdbbdnbdbccbddbbk',
  '.............kdbdknbbkdbdkdbdk',
  '..............kkk.kkk.kkk.kkk'
];
const feeler=[
  'kdhcbk','kdbcbk','kdbcbk','.kbcbk','.kbcbk','.kdbcbk','..kbcbk',
  '..kdbcbk','...kdbck','...kdbck','...kdbck','..kdbcbk','..kdbbk',
  '.kdbcbbk','.kdbbk','.kdbk','..kdbk','...kbkkk','....kbbk','.....kk'
];
const spore=[
  '.....kkk','...kkhlekk','..kheelllek','.kellwwllhak','.kelwwwlllak',
  'kellwwlllleak','khllllllllhak','kelllleellhak','.kaeeelleeak',
  '.kaheeeeehak','..kaahhhaak','...kkkaakk','......kk'
];
const talon=[
  '..........kkkkkk','.......kkkpmmpmpkk','.....kkpmpsspppmmpk',
  '...kkppsspppmkskpmk','kkkpppsnkpsmpkskspk','kksssnk.kpspkkskspk',
  '..kkk..ksppkkspkkpk','.......kspkkspk.kpk','.......kpk.kpk..kk',
  '.......kk..kk'
];
const pick=[
  '...............................kk',
  '..............................khk',
  '.............................kwhk',
  '............................kwhck',
  '...........................kwhcck',
  '..........................kwhhcbk',
  '..........................khhcbk',
  '.........................kwhhcbk',
  '.........................khhccbk',
  '........................khhhccbk',
  '........................khhhcbk',
  '.......................kkhhccbk',
  '.....................kkpppppppkk',
  '.....................kmmppmmmpmpk',
  'kkkkkkkkkkkkkkkkkkkkkpmsspmksppmk',
  'kpppppppppppppppppppkpssspsskspmk',
  'kssssssssssssssssssskpssspppppmk',
  'knnnnnnnnnnnnnnnnnnnknsssssssssk',
  'kkkkkkkkkkkkkkkkkkkkkkcbhhccbbk',
  '......................kbhhccbk',
  '......................kbhhccbk',
  '......................kbhhccbk',
  '......................kbhhccbk',
  '......................kbhhccbk',
  '......................kbhhccbk',
  '......................kbhhccbk',
  '......................kbhhccbk',
  '.......................kbhcbk',
  '.......................kbhcbk',
  '........................kbck',
  '........................kbck',
  '.........................kk'
];
const grip=[
  '..kkkkkkkkkk','..kpmkkmpkkmpk','.kpwppkmppkmppk','kppspkpspkpssk',
  'kpsskkpskkpskk','kspskkspkksskk','ksskk.ksk.kk','.kk...kk'
];
const plates=[
  '....kkkkkkkkk','...kchhhccbbckkk','..khhccbbchhccbbkk','.khccbddbbbcchhhcbk',
  'kccbbdbbkkkbbcccchcbk','kbbdkkkk...kkkbbccccbk','kkk...........kkkbbbbck',
  '.................kkkbbbk','....................kkkk'
];
const fin=[
  '...kkkkkkk','....kchhhhhhkkkk','.....kcbcccchhhhckkk','......kbbcccbbccchhhckk',
  '......kbbcccbbbccbbchhhck','.......kbccbbcccbbccbbcchck','.......kbbbcbbbcccbbccbbccck',
  '......kbbcbbbbbbcccbccccbbbbk','...kkkbbbbbdbbdddbccccccbbbdk','kkkchhhhhcccccccbbbbbbbbbbdddk',
  '..kkcbbbccchhhhhhhccccccbdddnk','....kkcbbbbbcccbccchhhcccbddnk','......kcbdbbbbbcccbbbbccccbddk',
  '......kcbdbddbbbbbbccccbbbddk','......kcbdbddbddddbbbbcccbdk',
  '.....kcbbdbddbbbdddbbbbbbdbk','....kcbbdbbbbbbdddbbbbbddndk',
  '...kcbdbbbbbbcccccbbbbdddnk','..kcbbbbbccccccchhhhccbddk','..kbbccccchhhhhhhccccbbdk',
  '.kbcchhhhhhcccccbbbbdddk','khhhccbbbbbdddddddnnnk','kkkkkkkkkkkkkkkkkkkk'
];
const webfoot=[
  '....kkkkkkk','....kchhccbk','....kbbcbbbk','....kdbcbdbk','....kdbcbbdk',
  '....kdbcbbdk','...kbccbbdk','..kbbccbbdk','..kbccbdbk','..kbcbbdbk',
  '..kbbbcbbk','..kbbccbbk','..kdbbcbbk','...kbccbdbk','...kbbcbdbk','...kbcbbdbk',
  '...kbbbcbbk','...kbbcccbbkk','..kbbcccbbccckkkk','.kbccchhccchhcccbkkk',
  'kchhccbbbbbbbcchhhcckk','kkbbbbccchhccbbbbbcccbk','..kkkkkkkkbbbbkkkkkbcck',
  '..........kkk.......kkk'
];
// The forward knee bends back under the cloak, even at full casting height.
const bentLeg=[
  'kkk','kdbbkk','kbbcbkk','kdbccbbkk','kdbbbccbbkk','kdbbbbbbcbck',
  'kdbbbbbbcbcck','kdbbbccbbbcchk','.kdbbbccbbchhk','..kdbbcbbbhhck',
  '...kdbbbbcchck','....kdbbbcchck','.....kdbbbccbk','.....kdbbbcbk',
  '.....kdbbcbk','.....kdbccbk',
  ...webfoot
];
const tatters=[
  '.....kkkkkkk','...kkchhcbbckk','..kchhccbbcbbck','.khccbbddbcbbcbbk',
  'kcbbdbddbcbbbcbbk','kbbdbddbbdbbddcbk','kbdndnbbddbddbcbk','kdndnbbdddbddbcbdk',
  'kndnbbdbdbbdnbcbddk','knnbbdbbdnbdnbcbddk','knbbddbdndbdnbcbbdk',
  'kbbddbdndbddnbcbdbk','kbbdbdnddbdndbcbdnk','kdbbdndbbdndbcbbdnk',
  'kbbdndbbdndbcbbndnk','kbdndbcbdnbcbbnddk','kdnnbcbdnbcbbndbdk',
  'kknnbcbdnbcbdnbbdk','..knbcdnbcbdnbbdk','..knbdnbcbdnbbbdk',
  '.knbdnbbcdnbbbdk','.kndnnbbdbbbbdk','knnknnbddbbbdk','knk.knddbbdnk',
  'kk..knndbdnk','...knndbdnk','..knndbbdk','..kndbdnk','.knddnk','kndnk','knnk','kk'
];
const train=[
  '........k','.......kbk','......kcbk','.....kcbk','.....kcbk',
  '....kcbk','....kcbk','...kcbdk','...kcbdk','..kbcbdk','..kcbbdk',
  '..kcbbbk','..kcbcbk','..kbbcbk','..kbbcbk','..kbbccbk','..kdbbcbk',
  '..kdbbcbk','..kndbcbk','..kndbcbk','..kndbbcbk','..kkndbcbk','...kndbbcbk',
  '...kkndbcbk','....kndbbcbbk','.....kndbbcbk','.....kkndbcbbkk',
  '......kkndbbccbk','........kndbbcckk','.........knndbbcbbkk',
  '..........kknndbbcccbbkk','............kknnddbbbcccbkkk',
  '..............kknnnddbbbccccbbkk','.................kkknnndbbbbbbbbkkk',
  '....................kkkkkkkkkkkkkkkk'
];
const lip=[
  '..................kkkkkkkkkkkkk','...............kkksssppppmmmmmm',
  '.............kkssppmmmmmppppppp','...........kksspmmpnnssssssssss',
  '.........kksspmppnsspppppppmmmm','........ksspppsnsppppmmmmmmpppp',
  '.......kssmpsnsppmmpppppppsssss','......kspmpssppmppssssnnnnnnnnn',
  '.....kspmpsspmpsssnnnkkkkkkkkkk','....kssppsspmpnnnkkkkkkkkkkkkkk',
  '....ksppsnsppnnkkkkkkkkkkkkkkkk','...ksppsnspnnkkkkkkkkkkkkkkkkkk',
  '..ksppsnspnnkkkkkkkkkkkkkkkkkkk','..kspnsspnkkkkkkkkkkkkkkkkkkkkk',
  '.kspnsspnkkkkkkkkkkkkkkkkkkkkkk','kssnsspnkkkkkkkkkkkkkkkkkkkkkkk',
  'kpsspnnkkkkkkkkkkkkkkkkkkkkkkkk','kpspnnkkkkkkkkkkkkkkkkkkkkkkkkk',
  'kppnnkkkkkkkkkkkkkkkkkkkkkkkkkk','kpnkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  'knkkkkkkkkkkkkkkkkkkkkkkkkkkkkk','kknnkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  '..kkknnnkkkkkkkkkkkkkkkkkkkkkkk','.....kkknnnnkkkkkkkkkkkkkkkkkkk',
  '........kkkknnnnnnnkkkkkkkkkkkk','............kkkkkkknnnnnnnnnnnn',
  '...................kkkkkkkkkkkk'
];
const eye=[
  '...aaaaa','..aeeleea','.aeelwleea','aelllwlllea','aelllwlllea',
  '.aeelwleea','..aeeleea','...aaaaa'
];
const split=[
  '....skekp','....skekp','...sklekp','...skekp','..skekp','..skekp',
  '.sklekp','.sklekp','.skekp','..skekp','...skekp','...sklekp','...sklekp',
  '..sklekp','..skekp','.skekp','.skekp','skllekp','sklleekp','kekkllkk'
];
const bellCrown=pixelLayers([bell,7,0],
  [lip,0,33],[lip.map(row=>[...row].reverse().join('')),31,33],[split,27,26],
  [eye,21,46],[eye,35,43],[eye,22,56],[eye,36,53]);
const ribbon=pixelLayers([tatters,0,0],[shroud,0,14],[tatters,7,17]);
const drape=pixelLayers([shroud,15,28],[shroud,1,29],[shroud,11,16],[tatters,7,3],[tatters,20,0]);
const robe=pixelLayers([drape,4,10],[drape,22,19],[mantle,0,8],[mantle,17,1],[tatters,14,0]);
const rags=recolor(tatters,{d:'v',b:'u',c:'r',h:'z'});
const tunic=pixelLayers([rags,14,16],[rags,0,9],[rags,9,0],[mantle,19,4],[rags,5,4]);
const crest=pixelLayers([fin,0,0],[dreamer,18,12]);
const iris=dreamer.slice(dreamerEye.top,dreamerEye.top+dreamerEye.height)
  .map(row=>row.slice(dreamerEye.left,dreamerEye.left+dreamerEye.width).replace(/[^aelw]/g,'.'));
const fronds=pixelLayers([feeler,2,0],[feeler,1,14],[feeler,0,24]);
const brim=[
  '..........kkhhkk','........kkhccbbbk','......kkhhbbdddkk','....kkchccddkkk',
  '..kkhhccbbdk','kkhhccbbbdk','kccbbbbbddk','kcbddddddbk','kdddbbbccbbk',
  'kdbbccchhhcckk','kbhhhccbbbcchckk','kccbbbdddbbbbcchckk','kkdddkkkddddbbbcchck',
  '..kkk...kkkkddbbbbcck','........kkkddddddddbk','...............kkkkkk'
];
const miner=pixelLayers([mantle,1,18],[hood,6,0],[brim,0,12]);
const lamellar=pixelLayers([mantle,7,12],[mantle,13,1],[plates,4,0],[plates,1,7],[plates,0,14]);
const legs=[
  pixelLayers([bentLeg,0,19],[bentLeg.slice(0,24),0,0]),
  pixelLayers([bentLeg,0,9],[bentLeg.slice(0,19),0,0])
];
const boot=[
  '...kkkkkkkkkk','..kbbchhccbbbk','.kbbccbbbbbdkk','.kdbbbbbddndk',
  '..kddddnnddbk','..kbhccccbbbk','..kbbbddddndk','.kdddnndbbbbk',
  '.kcbccchhhcck','.kbbbbbdbbddk','..kddnnnnddbk'
];

export function mineSpirit(kind:'knocker'|'spore'|'bell'){
  const deep=kind==='spore',toll=kind==='bell';
  const {group,body,materials,piece}=pixelRig(deep ? verdigris : toll ? velvet : copper);
  const head=piece(deep ? crest : toll ? bellCrown : miner,0,0,.06,deep ? 32 : toll ? 31 : 17,0);
  const cloak=piece(deep ? tunic : toll ? robe : lamellar,-3,0,.01,deep ? 23 : toll ? 32 : 22,0);
  const fringe=piece(toll ? drape : deep ? rags : mantle,-8,0,-.04,15,0);
  const pupil=deep ? piece(iris,dreamerEye.left-dreamerPivot.x,dreamerPivot.y-dreamerEye.top,.004) : null;
  if(pupil){
    head.add(pupil);
    head.add(piece(fin,-29,-17,-.006));
    cloak.add(piece(fin,-33,-18,.004));
    cloak.add(piece(rags,-19,7,.01),piece(rags,-9,4,.015));
  }else if(!toll){
    for(let i=0;i<3;i++)cloak.add(piece(plates,-20-i*2,-i*6,.003-i*.001));
  }
  if(toll){
    cloak.add(piece(ribbon,-32,0,.022),piece(ribbon,-18,2,.024));
    for(const dir of [-1,1]){
      const strip=piece(train,dir*13-7,35,-.06);
      strip.scale.x=dir;
    }
  }
  const tendrils=deep ? [0,1,2,3].map(()=>piece(fronds,0,0,.07,2,0)) : [];
  const hem=toll ? [-1,1].map(s=>piece(drape,0,0,s*.01,24,drape.length)) : [];
  const charm=toll ? piece(key,0,0,.13,3,0) : null;
  const feet=toll ? [] : legs.map(leg=>piece(deep ? leg : [
    ...boot,
    'kdbbcbdbdk','kdbbcbdbdk','kndbbdbbdk','kdddbbdddk','kbbdcbbbdk','kdbbbdddbk',
    'kdnnddddbk','kdbbbbdbdk','kndbddddbk','kdbbbdddbkk','kdbbdbbbcbkk','kbbddbdddbbbkk',
    'kdbbdddbbdbmpdk','knddnndnndksppk','kkkkkkkkkkkkkkk'
  ],0,0,-.03,5,deep ? leg.length : 15+boot.length));
  const claws=[-.02,.09].map(z=>({
    sleeve:piece(['...kkkkkkkk','..kchhcbccbk','.kccbbbdcbcbk','kbcbddndbbbck',
      'kbbddndbbbdk','kdbndnbbbbdk','kndndbcbbdk','kndbcbdbbdk','kdbcbdnbdk',
      'kdbbdnbbdk','kdbdnbbdk','kdndbbbdk','kndbdbdk','kdbbbdk','kndbdk','knndk','kkk'],0,0,z,6,4),
    hand:piece(kind==='knocker' ? grip : talon,0,0,kind==='knocker' ? .115 : z+.01,4,3)
  }));
  const tool=kind==='knocker' ? piece(pick,0,0,.095,3,16) : null;
  const cuffs=toll ? claws.map(({hand})=>{
    const cuff=piece(ribbon,-21,6,-.014);
    hand.add(cuff);
    return cuff;
  }) : [];
  const orb=deep ? piece(spore,0,0,.12,6,6) : null;
  const missile=deep ? piece(spore,0,0,1.3,6,6) : null;
  if(missile)group.add(missile);
  const finish=deathFinish(body);
  const smooth=MathUtils.smoothstep;
  return {group,update(m:PatrolMonster|null,time:number,acc:number,intro?:BossIntro){
    group.visible=!!m?.visible;
    if(!m?.visible)return;
    const {aim,lift,hit,rest,step,top,lean,headX,headY}=spiritPose(m,time,acc,intro?.pose);
    const blink=toll && m.travel?.moving ? Math.sin(Math.PI*m.travel.progress) : 0;
    body.visible=blink<.88;
    body.position.set(m.x,m.y+blink*.88-(1-(intro?.landing ?? 1))*2.4,1.05);
    body.scale.x=m.facing;
    body.rotation.z=0;
    for(const mat of materials)mat.color.setScalar(1+m.hitFlash*5+blink*3);
    head.position.set(headX/22,headY/22,.06);
    if(pupil && rest)pupil.material.color.multiplyScalar(1.9+.45*Math.sin(time*10));
    cloak.position.set((lean-(deep ? 6 : 3))/22,(top-(deep ? 36 : toll ? 53 : 27))/22,.01);
    fringe.position.set((-9+Math.round(2*Math.sin(time*4)))/22,(deep ? 56 : toll ? 76 : 42)/22,-.04);
    tendrils.forEach((v,i)=>{
      v.position.set((lean+9+i*5)/22,(top-36-i%2*6)/22,.07);
      v.scale.x=i%2 ? -1 : 1;
      v.rotation.z=.16*Math.sin(time*5+i)-.3*lift;
    });
    const thrust=m.sabre?.move==='stab';
    for(let i=0;i<2;i++){
      const side=i ? -1 : 1;
      if(toll){
        cuffs[i].position.y=(5+hit*11+rest*4)/22;
        hem[i].scale.x=side;
        hem[i].position.x=(side*5-5+Math.round(Math.sin(time*3+i*2)*2))/22;
      }else feet[i].position.set((side*(deep ? 14 : 15)+step*side*3-4)/22,Math.max(0,side*step*4)/22,-.03);
      const {hand,sleeve}=claws[i];
      const x=lean+side*11,y=top-(deep ? 55 : toll ? 70 : 36);
      const dx=(deep ? (i ? 17 : 26-18*lift) : toll ? 24 : 9)+lift*3+hit*(thrust ? 31 : deep ? 16 : 9);
      const dy=deep ? (i ? -24+lift*8 : -10+lift*12)+hit*(thrust ? 8 : -4) :
        -7+lift*(toll ? 13 : 21)+hit*(toll ? -6 : -5)+side*2-rest*3;
      let wristX=x+dx,wristY=y+dy;
      if(tool){
        // Keep both hands on the same long haft through the swing.
        tool.position.set((lean+7+lift*7+hit*4)/22,(23+lift*24-hit*2)/22,.095);
        tool.rotation.z=.02+lift*.98-hit*.13;
        const along=i ? -1 : 9;
        wristX=tool.position.x*22+along*Math.cos(tool.rotation.z);
        wristY=tool.position.y*22+along*Math.sin(tool.rotation.z);
      }
      sleeve.position.x=x/22;sleeve.position.y=y/22;
      sleeve.rotation.z=Math.atan2(wristX-x,y-wristY);
      sleeve.scale.y=Math.hypot(wristX-x,wristY-y)/13;
      hand.position.x=wristX/22;hand.position.y=wristY/22;
    }
    if(charm){
      charm.position.set(claws[1].hand.position.x-.12,Math.max(18/22,claws[1].hand.position.y),.13);
      charm.rotation.z=Math.sin(time*4)*.12-.43*hit;
    }
    if(orb && missile){
      orb.visible=aim>0 && !m.arsenal?.shot || !!intro;
      orb.position.set((41-21*lift)/22,(top-58+lift)/22,.12);
      const shot=m.arsenal?.shot;
      missile.visible=!!shot;
      if(shot){
        missile.position.set(shot.position.x+acc*shot.velocity.x,shot.position.y+acc*shot.velocity.y,1.3);
        missile.material.color.setScalar(1+smooth(shot.age,FUSE-.6,FUSE)*3*(1+Math.sin(shot.age*30)));
      }
    }
    if(!m.hearts)topple(body,m,1.05,.5);
    finish.enemy(m);
  }};
}
