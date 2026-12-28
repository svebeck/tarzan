import {pixelRig} from './forest-enemies.ts';
import {ART_PIXELS as px} from './render-scale.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const metal={
  k:'#09091a',d:'#141831',p:'#252950',m:'#394778',s:'#6479a0',v:'#adbed6',w:'#fffde8',
  b:'#5b331f',o:'#ae682c',g:'#ecac46',y:'#ffe38b',
  r:'#685358',a:'#b09482',l:'#e3cda9',h:'#fff1d2',
  n:'#08385a',t:'#147981',i:'#36d5bc',f:'#92ffe7',u:'#1760bb',c:'#1fb8ff'
};
const twin=(half:string[])=>half.map(r=>r+[...r].reverse().join(''));
const crown=[
 '............k',
 '...........kyk',
 '...........khk',
 '...........kyk',
 '..........kygok',
 '...........kgk',
 '...........kk',
 '..........kygk',
 '..........kygk',
 '..........kggk',
 '.........kgyyok........kk',
 '.........kygygk.......kyk',
 '........kgbggbok.....kgok',
 '..kk....kyoggggk....kggbk',
 '..kyk..kyogyoyogk..kyggk',
 '..kggkkyogckgoyggkkgyobk',
 '.kkgygyogcwcogoggyygobk',
 '.kykygogcwfcugyoogogpbk',
 '..kokoyogfcugoygbogbbk',
 '..kogyyyygggggggogggok',
 '..kyggggoooogggggggbok',
 '.kggobkkkkkkkkbbbboobk',
 '.kokkkddddddddkkkbggbk',
 '.kkkdkkddddkkkkddkkobpk',
 '..kkkffkddkiifikkdkogmpk',
 '..kdkwfkddkfwwikddkbgsmpk',
 '..kdktikddkittkdddkogpsmpk',
 '..kddkddppdkkkdddkbgoppsmpk',
 '..kldddprrpddddkkpbgksmpsmpk',
 '.klhrdaalhllarkdrpokkmsvvsmkk',
 '.klarrlhhhhlalrraspkksmpkkk',
 '.khlalhwallhhhaalsk.kppk',
 'klhrlhhlrralhhllark.kkk',
 'khrlhhlrrkrlahlhlark',
 'krallharkdkrallhhlak',
 '.klahlrrlalrrahlhlrk',
 '.kllhlalhllarahlhrak',
 '.klhhalhhhllalhlarak',
 'krhhlwhhalhllhhlark',
 'kalhlhhlaallhhlark',
 'kllhhhlrrlhhhlark',
 '.kahhlrralhllark',
 '..kllaralhhlrak',
 '.kalrralhlarak',
 '.klarrlhllark',
 '.kalarlllrak',
 'kalralhlrak',
 'kllalhlark',
 'karlhlrak',
 '.kalhlak',
 '.kallhark',
 '.krarlark',
 '..krarakk',
 '...kark',
 '....kk'
];
const cape=[
 'kkkkkkk',
 'kmssmmppkkkkkk',
 'ksmmmpppppmssmkk',
 'kmpppddppmmmmpmpkkk',
 'kpppddddppmpddpmmppkk',
 'kppdddndddppdddpmsmppk',
 'kpddddnntndpddddppmmppk',
 'kdddddntitndpddddppmsmpkk',
 'kddddddntitnnppddpppmsmppk',
 'kddddddnttitttnnnpppppmpppk',
 'kddddddntnitiiittnnpppppmppkk',
 'kddddddnntiitttiittnnnnppppppk',
 'kdddddddnniittnttiiittnnnnnpppk',
 'kdddddddntitnndnnttiiiiitttttnnk',
 'kdddddddntitnddddnnttttttiiittnnkk',
 'kddddpddntitndddddddnnttnnnttitntnk',
 'kdddppddntitnddppdddddnntndnntitkknk',
 'kdddppddntitnddpppddddddntnddnntnk.knk',
 'kdddppddntitndddpppddddddntnddnttk..kk',
 'kdddppddntitndddppppddddddntnddntnk',
 'kddpppddntftndddpppppddddddntnddntnk',
 'kddpppddntfiindddpppppddddddntnddntk',
 'kddpppddntititnddppmmppddddddntnddntk',
 'kddpppddntinittnddppmmppddddddntnddntk',
 'kddpppddntintitnddpppmmppddddddntndntk',
 'kddpppddntindtitnddpppmmppdddddntndntk',
 'kddpppddntindntitnddpppmmppddddntndntk',
 'kddpppddntinddntitnddpppmmppdddntndntnk',
 'kddpppddntindddntitnddpppmmppddntnddntnk',
 'kddpppddntindddntiitnddpppmmppdntnddnttnk',
 'kddpppddntindddntititnddpppmmppntndddntitnk',
 'kddpppddntindddntintitnddpppmmppntndddntitnk',
 'kddpppddntindddntindtitnddpppmmppntndddntiitnk',
 'kddpppddntindddntindntitnddpppmmppntntnnnttiitnk',
 'kddpppddntindddntinddntitnddppppmppttiiitttttiitnk',
 'kddpppddntindddntinddntititnddppppntiittiiiiittitnk',
 'kddpppddntindddntinddntiititnddppdnitndnnttttititnk',
 'kddpppddntindddntinddntinttitndddntitnddddnnntititk',
 'kddpppddntindddntinddntindntitnddntinddddddddnntitnk',
 'kddpppddntindddntinddntinddntitndntindddddnndddntitk',
 'kddpppddntindddntinddntindddntitntindddnnttnndddntitk',
 'kddpppddntindddntinddntindddntitttinddnttitttnnndntik',
 'kddpppddntindddntinddntindddntitntitnntitnntttttnnntk',
 'kddpppddntindddntinddntindddntindntitttinddnnnttiitntk',
 'kddpppddntindddntinddnttndddntinddntiitnddddddnnntitnk',
 'kddpppddntindddntinddntitnddntindddntitnnddddddddnnttk',
 'kddpppddntindddntinddntitnnnttinddddntiitnnddddddddnntk',
 'kddpppddntindddntinddnttittttinddddddnttitnnddddddddnnk',
 'kddpppddntindddntindddntittitindddddddnttitnnddddnnnntk',
 'kddpppddntindddntindddntindntitndddddddntititnnnntitttnk',
 'kddpppddntindddntindddntinddntitnddddddntinttittttitnntk',
 'kddpppddntindddntindddntinddntitnddddddntinddnttiitndntk',
 'kddpppddntindddntindddntindddntitnddddntinddddnnntitndnk',
 'kddpppddntindddntindddntindddntitndddntinddddddddnntitnk',
 'kddpppddntindddntindddntinddddntitnnnttnddddnndddddnntik',
 'kddpppddntindddntindddntinddddntiitttindddnttnnddddddnntk',
 'kddpppddntindddntindddntinddddntintiitnddntititnnndddddnk',
 'kddpppddntindddntindddntinddddntk.nntitnntitnnttitnnnddnk',
 'kddpppddntindddntinddntitndddntk....ntiititnddnntiitttnnk',
 'kddpppddntindddntindntititndntk......ntiitnddddddnnnttitk',
 'kddpppddntindddntinntitkntiitk........ntitnnnddddddddnttk',
 'kddpppddntindddntititnk..nttk..........ntiititnnnnndddntk',
 'kddpppddntindddntiitnk....nk............nnttiittttitnnntk',
 'kddpppddntinddntitnk.......................nnttiiittiiitnk',
 'kddpppddntinntitnk.............................nnnntttitnk',
 'kddpppddntititnk......................................nttk',
 'kddpppddntitnk..........................................nk'
];
const plate=twin([
 '..............kk','.............kvk','.........kkkkkvk','......kkkvvssssk',
 '.....kvvssmppppk','...kkvsmpogbppdk','..kvsmmpogobpddk','.kvsmmpogbmpdkkk',
 '.ksmmpogbmpddkmk','kvmppogbmpddkssk','ksppogbmmppdksvk','kppogbmsmpppksmk',
 'kogybmsmmmppkmpk','kygbpppmmppkppdk','kgbksvvsmmpkdddk','kkksmmmmmpppkkdk',
 '..kssmpppppmsssk','..kmpppddpppmmpk','..kppyoggggooook','..kbggobbbbbbogo',
 '..kogbkppmmmpkbg','..kgbksmpmmmmpkb','..kobsmpddkpmmpk','..kogpbkdddkmbbk',
 '..kkoggyyyyyyygo','..kpkbbbbbbbbbbk','..kmpmsvsvvvssmk','..kvvsmpppppmmpk',
 '..ksppddpppppddk','..kgggoooogggggg','..kbbbbbbbbbbbbb'
]);
const shoulder=[
 '...........kkkkkkkk','........kkkyyyygggokk','......kkgygbppppppgobkk',
 '....kkgygbkvvvvssmpkbobk','...kgygokvwwvvvssmmppkbok','..kygokvwwwvvsmppmpsmpkbk',
 '.kybokvvvsssmppdkkdmsmpkk','kygokssmmmpoogppdkdpmmppk','kgokmmpppbgygbmpppdppmmpk',
 'kobkppmpogbgoppbggbmpppmk','kgkpmpogboogogggbbogbpppk','kbkppogbbpgoobppdddbogbpk',
 'kdkpobpmpogbmpppddpppbokk','kpkbbpmsogbmpsssmmmpppbgk','kpkpmsmogmsvvvssskggooogk',
 'kkppppogmsskkkgggyyyyyggk','kbboggyyyyyyggobbbbbbbbk','kyyyggoobbbbbpppppppkkk',
 'kbbbpdddpmmssmmpppkk','...kpppppmmsmpppdk','....kkkkkkkkkkkkk'
];
const boot=[
 '.......kkkkkkkkk','......kvvvssmpppk','.....kwvssmmppddk','....kvsmmmppddppk',
 '...kvssppppmmmssk','..kkmmpssvvvssmpk','.kvvssvvvsmmppddk','kvssmsvsmsmppddk',
 'kspmpmvsmpppmmpk','kpppmsmmppkkpppk','kppmsmpkkpggbppk','kkmsppkogggbogbk',
 '.kogggggbpppbbgk','..kgbbkvssmpppk','...kvvsmpppddpk','...ksmgobbppdpk',
 '...kmgoovmppdpk','...kpobksmpddpk','...ksmpksmpddpk','...kvmpkmpdddpk',
 '...kvspkppddmpk','...ksmpkddpmmpk','...kvvsvvvvsmpk','..kvsmpmpmmssmpk',
 '..kmmppoggggookk','.kssoggbbmmpppdk','.kgobbbpvvvsmpdk','kbbpmssvsmppdmpk',
 'kppsvvsmpdpppmpk','kssvvsspmpmsvsmpk','kvssmpmsvsmpdpppk','kpmssvsmppddpppdk',
 'kssmmppddpppkkkkk','kddddddddkkkk','kkkkkkkkk'
];
const flag=twin([
 'kkkkkkkk','kogygggb','kgbpmmmo','kommpmgo','kospmpgo','kommpgbg','kobpgbmg','kobgboog',
 'kobsmpgo','kobsmpgo','kobpmpgo','kobpmgbo','kobmgomg','kobogbog','kogbmgbo','kogogoyg',
 'kobbmgoo','kogsmpgo','kogsmpgo','kogpmogo','kobpmbgo','kgbmpgoo','kgpmbgpg','kogbgomg',
 'kbogbogo','kgbpppgo','kbkkppgo','kk.kopgo','....kgog','.....kgo','......kg','.......k'
]);
const fist=[
 '...kkkkkkkk','..kssvsvsmpk','.kvwvsvvssmpk','kvssmpsmppppk','kmmppdmpdkpdk',
 'ksssvssvsvvsk','kmmpmppmpmpdk','kdpdkddpdkpdk','kssmmsmmpmpdk','kmmpppppdddk','kkkkkkkkkkk'
];
const gem=twin([
 '........kk','........ky','.......kyg','......kygc','.....kygcw','....kygucw','...kygucwf',
 '..kygucwff','.kygucwfff','kyguccffff','kogwwwwwww','kbouuucccc','.koguuuccc',
 '..koguuucc','...koguucu','....kogucu','.....koguc','......kogu','.......kog','........ko','.........k'
]);
const top=twin([
 '..............kk','..............ky','.............kyg','.............kyo','.............kyo',
 '............kgyg','............kggg','...........koggg','.....k....kkgygb','....kyk.kkgygbbk',
 '....kgkkgygbpppk','....kgygobkppppk','...kgygbkppppppk','.kkggobkpppppppk','kyggbbkppppppppk',
 '.kkogokppppppppk','...kgbkppppppppk','...kggokpppppppk','...kogoopppppppk',
 '..kyoggobppppppk','.kggbkbgobpppppk','kgobk..kogbppppk','kkk...kkoggbpppk',
 '.....kyggbbggbbk','......kkogkkoggo','.......kgo..kogg','.......kk...kggg','...........kogbb',
 '...........kgbgg','...........kggby','............kogg','.............kkk'
]);
const shaft=['kkkkkk','kyyygk','kggobk',...Array(24).fill('kgyobk'),'kygggk','kbbobk'];
const grip=['.kkkkkk.','kyyyyggk','kgooogok','.kgyook.','..kkkk..'];

export function echoKing(){
  const {group,piece,body,materials}=pixelRig(metal);
  const half=piece(cape,0,71,.01);
  const other=piece(cape,19,71,.009);
  other.scale.x=-1;
  const legs=[-1,1].map(side=>{
    const foot=piece(boot,side*12,35,.025,9);
    foot.scale.x=-side;
    return foot;
  });
  const torso=piece(plate,0,66,.03,16);
  const cloth=piece(flag,-1,39,.04,8);
  const pauldrons=[-1,1].map(side=>{
    const arm=piece(boot,side*20,61,.05,8);
    arm.scale.x=side;
    const plate=piece(shoulder,side*17,76,.06,11);
    plate.scale.x=side;
    return {arm,plate};
  });
  const beard=piece(crown,-15,105,.07);
  const stone=piece(gem,-3,61,.08,10);
  const hand=piece(fist,20,38,.09,6);
  const stick=[piece(shaft,-32,68,.08,3),piece(shaft,-32,39,.08,3),
    piece(grip,-32,70,.09,4),piece(grip,-32,28,.09,4),piece(grip,-32,11,.09,4),
    piece(top,-32,102,.1,16),piece(gem,-32,95,.11,10),piece(grip,-32,7,.1,4)];
  const gripHand=piece(fist,-32,48,.12,6);
  const rest=stick.map(s=>s.position.y);
  for(const mat of materials)mat.transparent=true;
  return {group,update(m:PatrolMonster,time:number,seated:boolean,age:number,salute:number){
    group.visible=age>=0?age<2.1:!!m.hearts;
    if(!group.visible)return;
    const fall=age<0?0:Math.min(1,age/.66);
    const t=m.attackTime;
    const wind=t===null?0:Math.min(1,t/m.rules.windup);
    const strike=t===null?0:Math.max(0,Math.min(1,1-(t-m.rules.windup)*2));
    const cast=m.echoCast && t!==null;
    const second=cast && m.attackPhase===2 ? Math.max(0,1-Math.abs(t-m.rules.windup-.62)*2.8) : 0;
    const lift=Math.round(17*(salute || (cast?0:Math.min(wind,Math.max(0,(1-wind)*5)))));
    const slump=Math.round(17*fall+(seated?12:0)+(m.opening?5:0));
    const bob=Math.round(Math.sin(time*3))-slump;
    group.position.set(m.x,m.y,1.12);
    body.scale.x=seated?1:-m.facing;
    const step=t!==null || seated || fall?0:Math.sin(m.stride*.23);
    for(const [i,leg] of legs.entries()){
      const side=i*2-1;
      leg.position.set(side*(12+Math.round(step*4)+(seated?4:0))/px,(35+Math.max(0,Math.round(side*step*4)))/px,.025);
      const {arm,plate}=pauldrons[i];
      arm.position.set((side*20-(i?0:5))/px,(61+bob+(i?0:lift))/px,.05);
      plate.position.y=(76+bob+(i?0:Math.round(lift*.5)))/px;
    }
    half.position.y=(71-Math.min(5,slump))/px;
    other.position.y=(76+Math.round(bob*.5))/px;
    torso.position.y=(66+bob)/px;
    cloth.position.y=(39-Math.min(6,slump))/px;
    beard.position.y=(105+bob-Math.round(4*fall))/px;
    stone.position.y=(61+bob)/px;
    hand.position.y=(38+bob+(cast?Math.round(wind*strike*20):0))/px;
    stick.forEach((s,i)=>s.position.y=rest[i]+lift/px);
    gripHand.position.y=(48+lift-Math.round(slump*.5))/px;
    for(const mat of materials){
      mat.opacity=age<0?1:Math.min(1,(2.1-age)*2.5);
      mat.color.setScalar(1+m.hitFlash*2.5);
    }
    const glow=cast ? 1+Math.max(second,wind*strike)*2.6 : 1+salute;
    stone.material.color.setScalar(glow);
    stick[6].material.color.setScalar(glow+lift*.09);
  }};
}
