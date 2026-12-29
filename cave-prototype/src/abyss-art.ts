import * as T from 'three';
import {deathFinish,topple} from './death-art.ts';
import {alignActorSprites} from './pixel-sheet.ts';
import {pixelRig} from './forest-enemies.ts';
import {demonTiming as timing,pit,throneX, type Abyss} from './abyss.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import {smooth} from './tomb.ts';

const twin=(half:string[])=>half.map(r=>r+[...r].reverse().join(''));
export function throne(x=throneX,y=13){
  const {group,piece}=pixelRig();
  piece(twin([
    '................ky','.............k.kyw','.........k..kykkoy','........kyk.kyyoyo',
    '.......kyyokoyyoco','...k..kooooyyoccrc','..kykkycccrrrrRRrr','.kyyokcdrrrRRRrrRR',
    '.kookkdrRRRrrroorr','..kckdrRRrroRRRRro','..kykdrRroRRrrrrRR','..kokdrrrRRrrroorr',
    'kkockdrroRrroooooo','kyockdrrRRroorrRRr','kyockdrRRrroorrRRr','koockdrRrrroorrRRr',
    'kccckdrrrRrroorroo',...Array(15).fill('kcyckdrrRrrrroooro'),
    'kyyookrRRrrrrrrrrr','kyhyyokrrrrrrrrrrr','koyyockkyyyyyyyyyy','kkccckdrrRRRRRRRRR',
    '.kockkddddrrrrrrrr','.koyyyyyyyyyyyyyyy','.kccocccoccccccccc','.kkocddddddddddddd',
    '..kcckkkkkcccccccc','..kock...kkkkkkkkk','.kyyoook..........','kkkkkkkkk.........'
  ]),0,42,0,18);
  group.position.set(x,y,.4);
  group.scale.set(2,2,1);
  return group;
}

const carapace=twin([
  '.............kk.........kkkkkkkk',
  '.............kffkk....kkrrRRRRoo',
  '............kgfffkkkkkrRoooyyyyy',
  '............kggggffffkrRoyywwwww',
  '............kgggggffuukroyywwwww',
  '...........kggfffuuuknkRoyywwwww',
  '..........kggffuunnknnkRoyyyyyyo',
  '..........kffuunnnknnnkRoooyyyoR',
  '..........kfuunnnnkuuukkRRoooork',
  '..........kufnnnuknufgfukRoooork',
  '..........kunuuuknnnfggfukRRorrk',
  '..........kuufukrknnnufggfukRrkk',
  '.........kuufukooknnnnuffggfukkR',
  '........knnkkRooknnnnnuffffuukro',
  '........knnkRoyoknnnnnnnnnnukroy',
  '.......knnkRoyykunnnkkkkkknkRoyy',
  '.......knnkRoyyRkufffuffggkRoyww',
  '........knukRooyrkuuuufggfkRoyww',
  '........knuukRooknnnnnuufkRoooyy',
  '.........kkuukRRknnnnnnnukrooooy',
  '..........kkunkrknuuuffffkRooooR',
  '...........kkunnknnuffffkRooRRkk',
  '...........kkunnnnnnnukRooRkkknn',
  '...........kknnnnnnnukRoRknnufgg',
  '............knnnuuunkroRknnufffu',
  '.............kknnnnnukRrknnnnuuu',
  '..............kknnnnnukknnnnnnnn',
  '..............knuufffuuuukkknnnn',
  '............kuffggfffuuukkkkkkkk',
  '..........kffgfuuuuufggggfuukkkk',
  '........kggfuunnnnuffffuuukrokrR',
  '.......kffuunnnnnnnnuuuukkrokRoo',
  '.......kfuunnnkrRknnnnnknRokRoyy',
  '.......kunnnnkRoyRknnnnknRokRoyy',
  '.......knnunkRoyykknnnkknrokrRoy',
  '.......knuunkRooknnnnkknnRoknRoo',
  '.......kuufkRoRknnnuukknnrRknnrr',
  '.......kuufkrRknnnuukkknnnkknnnn',
  '........kufknrknnnuukkkknnkknnnn',
  '.........kunrknnnnuukkkknnkknnnn',
  '..........kuunnnnnuukkkknnkknnnn',
  '...........knnnnnnuukkkknnkknnn.',
  '...........knnnnnnnukkkknnkkk...',
  '...........knnnnuffuukkkkkk.....',
  '...........knnuffggffukkkk......',
  '...........knufffffuuunukk......',
  '...........knnuuuuunnnnukk......',
  '...........knnnnnnnnnnukk.......',
  '...........knnnuffuunnnk........',
  '...........knnuffffuunnk........',
  '...........knnuffuuunnnk........',
  '...........knnnuuunnnnkk........',
  '...........knnnnnnnnukk.........',
  '...........kknnnnnnuuuk.........',
  '..........kkffuunnnnuuuk........',
  '.........kffgggffuufffuukk......',
  '.........kggggffffgggfuuuk......',
  '.........kfffkkufffuukkfuuk.....',
  '........kkkhlkkffukkhlkkfuukk...',
  '........khwhlkkhlkkwhlkkhlkuuk..',
  '........kwhllkwhhlkhllkwhlkkuuk.',
  '........khlllkwhllklllkhlkkknnk.',
  '........kkkkkkkkkkkkkkkkkkkkkkk.'
]);
const iron={
 k:'#0e0919',n:'#211126',u:'#43223b',f:'#683955',g:'#965872',j:'#cf8391',
 d:'#4a2326',b:'#804021',a:'#c0772f',G:'#f4b543',H:'#ffe290',
 l:'#986254',m:'#c99b79',s:'#e3c2a1',h:'#fff0cd',w:'#fffbec',
 r:'#831329',R:'#de291a',o:'#ff6417',y:'#ffcd29'
};
const mask=twin([
 '................kG','................kH','...............kHG','...............kGa',
 '..............kGGa','.............kGakG','............kGbkka','.......k..kkGakkka',
 '.......GkkGGbkhsmG','......kHGGabkhwhma','......kGabbkhwwhsa','.....kGaakkhwwhhsa',
 '.....kGbkshhwhhssh','....kGakhwhhssshhm','....kabkhhssmmhhhl','...kGabshsssslshsm',
 '...kGbshssmmlhhsmh','..kGakmsmlldlhhssh','..kaksmllkkklsmssh','..kaklkkkrrkklmssh',
 '.kGbkkrooyyoklsmsh','.kGkkRoywwyolmsssh','.kakslRoRoklmsmslh','kGakhsllkklmsslsmd',
 'kGbkmsmslkssmsmsdk','kbkksmsslkssmsmsll','kk.ksmsmdlssmsmsss','....kssmdmsmsslmml',
 '....ksslkmsmslkkkk','.....ksmlmsmlkknnn','.....kmslmmlkkdkkk','.....ksmdmlkkrkkkk',
 '......kmlslkkdkkkk','......kmlhlkdkkkkk','.......kmhlkdkkkkk','.......klhlkdkkkdd',
 '.......kmhlkkkdlll','........kshkkdlmss','........klsdlmsshh','.........kmmlssmll',
 '..........kmlmhssm','...........klmssml','............kllmmd','.............kkkdd','................kk'
]);
const echoMask=twin([
 '.........kG','....k...kGa','....GkkkGab','...kHGakGhm','...kGakshhs',
 '..kGabshwhh','..kGkhhhsms','.kGakhssmms','.kGblsmllmh','.kakslkkklm',
 'kGbkkoyyRkl','kakmklywkml','kkksmldklmd','..kmlsmsmml','...ksmlsmss',
 '...kmlmslkk','....kmlskkk','....klmlkrd','....ksmlklm','.....klmssm',
 '.....kmlmls','......kkmml','........kkk'
]);
const wail=twin([
 '..kkdd','..krrR','.krrRo','.krRoy','kdrRoy','krrRoy','krrRod','krRodd','kRoddm','kddmls'
]);
const horn=[
 '...............kkkkkkkkkk',
 '...........kkkkgjjggfgggfkkk',
 '.........kkggffkfffgkkggffufkk',
 '........kffkkuggkfufukufggfkufkk',
 '.......kgfuukkgfkufnuknuffgkfuffk',
 '......kgfgfuukfukfnnuknnufgfkffufk',
 '.....kgufggfukukkunnuknnuufukuguufk',
 '....kgfkkufufkuknuunuknnnuufknuffuk',
 '...kgffuknuuuknkknnunkunnnnuknuufuk',
 '..kgfuffkunnnknunnnknkknnnuuknnuuuk',
 '.kgfugffuknnknunnnknnnkkunnknnnnuuk',
 'kgffkuuufknnkunnnknunnnnkkkkknnnnnk',
 'kufuknuuuknknnnnknnnnnnkk...kkkkkk',
 'kufukkunnkuknnnkkknnnkk',
 'kuffukknnknnnnk..kkkk',
 'kufffukknnnnkk',
 'kuufffukknnkk',
 'knuufffukk',
 'knnuuuuk',
 '.knnnnk',
 '..kkk'
];
const band=[
 '...kkk','..kHHGk','.kHGaaGk','kHGabkak','kGabk.Gk','kGabk.k',
 'kGak','kHak','kHGk','kGGak','kaGGbk','kbGGGak','.kbGaHak','..kbaGk','...kkk'
];
const curl=[
 '.........kk',
 '........kagkk',
 '.......kGagffkk',
 '......kHGgkkffukk',
 '.....kGGabbkgffukk',
 '....kGakbGakufffukk',
 '...kGabk.Gbkkuufffuk',
 '..kGaGk..kk.kknuuuk',
 '..kabbk.......kkkk',
 '.kgffuk',
 '.kgffuuk',
 'kfgfguuk',
 'kgfgfuuk',
 'kfugffuk',
 'kuukuuuk',
 'kfgfkuuk',
 'kgfffuuk',
 'kuffffuk',
 '.kufffukk..............kk',
 '.kgufugfukk...........kfk',
 '..kugfugffkkk........kufk',
 '...kufkuffggfkkk..kkkufk',
 '....kuukkuffgggkkkffggk',
 '.....kkunkuffkkgkfuffk',
 '.......kknkuuffufufkk',
 '.........kkkknuukk',
 '.............kkk'
];
const maw=twin([
 '..................kkkG',
 '.............kkkkkGaGG',
 '..........kkkGHaabggab',
 '.........kGaabkkkGGbks',
 '........kGabkkmmkGbksh',
 '.......kGakkkshskabkmh',
 '......kGakmmklhskkkkmh',
 '.....kGbkshsklhskrdklh',
 '....kGbkmlhsklhmkrRklh',
 '...kGbkmsmhskmlmkrrkls',
 '..kGakmhskmskkllkrrrkl',
 '.kGakklhskmlkkllkrrRkl',
 '.kGbkklhskmlkrkkkrRork',
 'kGakkrlhskmlkrrrRrRork',
 'kGbkrRklskklkrroorroor',
 'kabkrRklmkrkrrRooRooRo',
 'kbkkRRklmkrRRoRooRooyo',
 'kkkrRorkkrrooooRoyyoyo',
 'knkrRorkrRRoooyoyyoyyy',
 'knkrrRrrRoooRoyyoyyywy',
 '.knkrrkroooRoooyyywwww',
 '.knkrrkkrrooyoyyywwwww',
 '..knkkmlkrRooooyyywwww',
 '..kbkkslkrRoooyyywwwww',
 '...kbkhlkrRokkyyyywwww',
 '....kbshlkRokmkyykkyyw',
 '....kkmhskrokhlkykmkyy',
 '.....kbmskkolhlkykhlky',
 '......kbolkklhhlklhlko',
 '.......kGbkklhhmklhhlk',
 '........kGabkmhsklhhlk',
 '.........kkGbkmlkmhslk',
 '...........kGakkkklmkb',
 '............kbGGbbkkba',
 '..............kkGaaGag',
 '................kkgbkG',
 '..................kkka',
 '....................kG',
 '.....................k'
]);
const mantle=[
 '...........kkk...............kkk',
 '.........kkfgfkk..........kkkgfgkk',
 '.......kkgffuffgkkk...kkkkfgfffufkk',
 '......kggffunuffgggkkkgggffffuuffgfkk',
 '....kkgffuunnuufffgfffffuuuffggfffgfgkk',
 '...kggffuuuknnnuffffffunnnufgffuuuffggfk',
 '..kgffuunnnnkkunnnuuuuunnufgfuuuuufuffgfk',
 '.kgfuununnkkggfuknnnnnuuffufuuunnnufuuufk',
 'kffuuknnkkfgffggfkknnnnkuufnnnnnuufgffuuk',
 'kfufkkkfgffuuuffgfuknnukknuuunufggfffggfuk',
 'kugfffgffuuunnuufgfkkkngfkkunufffuuunnuffk',
 'kuffffuuuuuknnuufukuuffffugfnnnnnnnnnnuuk',
 'kfuunnuuffffkkununkknunnuuufffgfuknnuukk',
 'kunnukggufffgfkknnnnufgffuuffugfgfuukk',
 'kunnkffuunnuugffkkkufguffffuufffuufk',
 'kunnkfuunnnnuufuffggffuunuuuuuuunuk',
 'knnnkffunnnnnnnuufffuuunnnkkkkunnk',
 'knnnnkffuuunnnnnunuuuuunnkgggfkkk',
 'knnnnkkggfuuuuunnnnnunnkggfuffk',
 'knnnnnnkkfffuuuunnnnnnkggfuuuk',
 'knnnnnnnnkkgfuuunnnnukggfuunk',
 'knnnnnuuunnnkkffunnkugffuunk',
 'knnnkggffuunuuuuukkugfuunnk',
 'knnkffuuffgffuuuuukfuunnnk',
 'knkffunnuuffgfffukfuuunnk',
 'knkfunnnnnuffffkkfuunnnk',
 'kngfunnnnnnnuukgfuunnnk',
 'kngffuuunnnnnkffuunnnk',
 'knkgggffuuunkffuunnnk',
 'knnkffggffukffuunnnk',
 'knnnkfffggffuunnnnk',
 'knnnnkkkffuunnnnkk',
 'knnnnnnnkkkkkkkk'
];
const wrist=[
 '.....kkk......kkk',
 '....kggfkk..kkffgkk',
 '...kgffuugkkggffffgkk',
 '..kgfuffffggfffuuuffgk',
 '.kgfuffuuffffuuunnuffgk',
 '.kffuuunnuuuunrrkknuufk',
 'kgfuunkrknnnkrRoknknuufk',
 'kgfuukRorknkrRoyknnnnuuk',
 'kffuukRoykkRookyknkrrnnk',
 'kfuunkRookRokkkokkrRonuk',
 'kuunnkroRokknkrRkrRoknuk',
 'kuunkkrRoknukrRkkrRknnuk',
 'knukffkrRknkffkkRoknnuuk',
 'knkgggfkkggfuggfkkkufffk',
 'kkggffgggfuuuffggggggffk',
 'kgffuuffffuuuuffffffffuk',
 'kffunnuuffuunnuuffuuuuuk',
 'kfunuuunnuunnnuunnuuffuk',
 'kufgfffuunnnnnnnnnuffgfk',
 'kgffuufffgfffugggggffufk',
 'kfuukuuuffgggffuuuffuunk',
 'kkukkgfuuuffuuuunnufunk',
 '..kkkffuunnuuuunnnnukk',
 '....kggfffuuunnnnnnk',
 '....kHGGggggggggggGk',
 '...kHGGGGGGGGGGGGGGGk',
 '...kGabbaaabbbbbaaaGk',
 '...kbabbbbbbbbbbbbbbk',
 '...kufggggfffgfffufuk',
 '...kfgfuufffgfuuuffuk',
 '..kgffuuuufffuuunuffuk',
 '..kffuunnuuuuunnnnufuk',
 '.kggfffuunnnnuuufggffk',
 'kgffuffgguuuggffggfffgk',
 'kfuuuufffgggffffuuuffuk',
 'kuunnnuuffffuuunnnuuunk',
 'kunnnnnnnnnnnnnnnnnnnnk',
 '.kkkkkkkkkkkkkkkkkkkkk'
];
const claw=[
 '...kkkk','..kgffgkk','.kgffuffk','kgffuufffk','kffuunnuuk',
 'kfuuffggfk','kgffffffuk','kuuunnnuuk','kGGggaaabk','kabbbaGGak',
 'kfgfffufuk','kuuuuuunk','klmmmlkk','kshhsmlk','kswhsmlk',
 'kshhsmlk','kshhsmk','.klhsmk','.klhsmk','..khmlk','..klhlk',
 '...klmlk','....kllk','.....kkk'
];
const link=['..kkk','.kHGak','kGakbk','kGbkk','kbak','..kk'];
function choir(){
  const {group,body,piece,materials}=pixelRig(iron);
  type Part=ReturnType<typeof piece>;
  const arms:{arm:Part;nails:Part[];sign:number}[]=[];
  const faces:{face:Part;mouth:Part;ram:Part;tip:Part;trim:Part}[]=[];
  piece(carapace,0,carapace.length,.02,32);
  for(const sign of [-1,1]){
    function side(rows:string[],x:number,y:number,z:number,pivot=0){
      const p=piece(rows,x*sign,y,z,pivot);
      p.scale.x=sign;
      return p;
    }
    side(mantle,0,88,.03);
    side(mantle,2,97,.027);
    side(mantle,19,83,.036);
    side(wrist,43,76,.01,12);
    side(mantle,11,101,.026);
    const ram=side(horn,9,121,.04);
    const tip=side(curl,53,111,.041);
    tip.scale.x=-sign;
    const trim=side(band,31,122,.042);
    side(band,46,109,.043);
    const face=side(echoMask,36,90,.08,11);
    const mouth=side(wail,36,76,.09,6);
    faces.push({face,mouth,ram,tip,trim});
    for(let i=0;i<9;i++)side(link,43-2*i,73-4*i,.075);
    const arm=side(wrist,54,59,.055,12);
    const nails=[-1,0,1].map(i=>side(claw,54+9*i,25+(i===0?0:3),.065,5));
    const thumb=side(claw,37,29,.06,5);
    thumb.scale.x=-sign;
    nails.push(thumb);
    arms.push({arm,nails,sign});
  }
  const belly=piece(maw,0,70,.09,22);
  const skull=piece(mask,0,123,.1,18);
  const throat=piece(wail,0,95,.11,6);
  alignActorSprites(body);
  return {group,claws:arms.map(a=>a.arm),pose(t:number,wind:number,talk:boolean,hit:number,move:number,side:number,rest:boolean,a:Abyss){
    const voices=move===3;
    const beat=timing.voices.findIndex(cue=>a.clock<cue+.05);
    const singing=(index:number)=>voices && beat===index && a.clock>timing.voices[index]-.61;
    const low=singing(2) && a.enraged;
    const bob=Math.round(Math.sin(t*3)*1.5-(move===0?13*wind:0)-(rest?8:0));
    skull.position.y=(123+bob)/22;
    throat.position.y=(95+bob)/22;
    throat.visible=singing(2) && !low || talk && Math.sin(t*21)>0;
    for(const [i,f] of faces.entries()){
      const lift=singing(i)?5:0;
      f.ram.position.y=(121+bob)/22;
      f.tip.position.y=(111+bob)/22;
      f.trim.position.y=(122+bob)/22;
      f.face.position.y=(90+lift)/22;
      f.mouth.position.y=(76+lift)/22;
      f.mouth.visible=singing(i);
    }
    for(const {arm,nails,sign} of arms){
      const lift=Math.round(move===2?wind*24:move===1 && side===sign?wind*15:move===0?wind*8:0);
      arm.position.y=(59+lift)/22;
      nails.forEach((s,i)=>s.position.y=(lift+(i===3?29:i===1?25:28))/22);
    }
    for(const m of materials)m.color.setScalar(1+hit*3.5);
    for(const [i,f] of faces.entries())if(singing(i))f.face.material.color.setRGB(1.7,.7,.42);
    if(singing(2) && !low)skull.material.color.setRGB(1.7,.7,.42);
    belly.material.color.setScalar(1+hit*3+(low?2:wind*.48)+.09*Math.sin(t*14));
  }};
}

export function abyssArt(texture:T.Texture){
  const root=new T.Group(),seat=throne(),actor=choir();
  actor.group.name='abyss-demon';
  root.add(seat,actor.group);
  const death=deathFinish(actor.group);
  const base=new T.Mesh(new T.PlaneGeometry(156,24),new T.MeshBasicMaterial({color:0x100b1b}));
  base.position.set(301,-11.5,.1);
  root.add(base);
  const glow=new T.Sprite(new T.SpriteMaterial({map:texture,color:0xff3120,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending}));
  root.add(glow);
  const fx=pixelRig();
  root.add(fx.group);
  const bolt=['..rRr..','.rRoRr.','rRoyyoR','Roywwyo','rRoyyoR','.rRoRr.','..rRr..'];
  const shots=Array.from({length:10},()=>fx.piece(bolt,0,0,1.58,3.5,3.5));
  const shardsOfIce=Array.from({length:4},()=>fx.piece([
    '....i....','...iwi...','..iwhwi..','.iwhhhwi.','iwwwwwwwi','.ithhhhi.','..itthi..','...iti...','....i....'
  ],0,0,1.63,4,4));
  const flame=['....y....','...oyo...','.r.oyo..r','.Rryyo.or','rRoyooyRr','rRoywyyoR','.rywwwyR.','..owwwo..','..ywwyo..','..owwyo..'];
  const charge=fx.piece([
    '.......o.....','......oo.....','....o.oy.....','..o.ooyo...o.','..rooyyo..or.',
    '..Royyyo.oyr.','.rRyywyoyyR..','oRyywwyyyyo..','.RoywwwhyyRo.',
    '.RoywwwwhyRo.','..roywwhyoR..','...rRoyooR...','.....rrr.....'
  ],0,0,1.62,6,11);
  charge.name='demon-kindling';
  const fires=Array.from({length:5},()=>fx.piece(flame,0,0,1.4,4.5,10));
  // Broken basalt lifts off the floor before a vent erupts. For the leap,
  // loose stones only start rattling once the demon commits to landing.
  const crust=[
    '..............kk.............',
    '....kk.......kmuk.....kk.....',
    '...kmguk..kkkgugkR..kmmuk....',
    '.kkguunkRkguskunkorkguunkkk..',
    'kguskkRookknkoRkoyokkgnkkugk.',
    'kkknnkkoyyoRkyoyyRkRrkkunngkk',
    '...kkkrRkRoywyyRrkkr..kkk....',
    '.......r..koyRkk.............',
    '...........Rrk...............'
  ];
  const vents=fires.map((_,i)=>{
    const rock=fx.piece(crust,0,0,1.42,14,6);
    rock.name='lifting-basalt';
    const embers=Array.from({length:6},(_,j)=>fx.piece(j%2 ? ['oy','R.'] : ['kmk','guk','kkn'],0,0,1.44));
    const light=glow.clone();
    light.material=glow.material.clone();
    root.add(light);
    return {rock,embers,light,flip:i%2?1:-1};
  });
  const shards=Array.from({length:18},()=>fx.piece(['.kgmmk','kggguk','kuusnk','.knnk.'],0,0,1.5,3,2));
  function update(a:Abyss|undefined,boss:PatrolMonster|undefined,time:number,x:number,y:number,entrance=0){
    root.visible=!!a && (a.busy || x>228 && x<375 && y<38);
    if(!a || !root.visible)return;
    const t=a.age,ghost=a.apparition,live=boss?.demon && boss.hearts;
    const waiting=a.demon?.hearts && y<10 && x<295 && !live;
    const talking=a.busy && t>2.65 && t<4.9;
    const wind=a.busy ? ghost.jump*(1-ghost.fall) : a.movement===0 ? smooth(a.clock/timing.leap)*(1-smooth((a.clock-timing.land+.28)/.28)) :
      a.movement===1 ? smooth(a.clock/.6)*(1-smooth((a.clock-1.9)/.45)) : smooth(a.clock/.99)*(1-smooth((a.clock-timing.erupt+.18)/.18));
    const fallen=a.demon && !a.demon.hearts && a.demon.visible ? a.demon : undefined;
    actor.group.visible=a.busy ? ghost.scale>0 : !!live || !!fallen || !!waiting;
    actor.group.rotation.z=0;
    if(!fallen)death.reset();
    glow.material.color.setHex(boss?.king && !a.busy?0x15caff:0xff3120);
    glow.visible=!!live || a.busy && t>1.55 || a.volley>0;
    if(actor.group.visible){
      const size=a.busy?ghost.scale:1;
      actor.group.scale.set(size,size,1);
      actor.group.position.set(a.busy?ghost.x:a.demon!.x,a.busy?ghost.y:a.demon!.y,.76);
      actor.pose(time,entrance || wind,talking || entrance>.6,a.busy?0:a.demon!.hitFlash,entrance ? 2 : live ? a.movement : -1,a.demon!.facing,!!live && a.resting,a);
      if(fallen){topple(actor.group,fallen,2.1,1.12);death.enemy(fallen);}
      glow.position.copy(actor.group.position);glow.position.y+=2;glow.position.z=.7;
      glow.scale.setScalar(size*2.36*(3.45+wind));
    }else if(a.busy){
      glow.position.set(ghost.x,ghost.y+1,1.3);glow.scale.setScalar(3);
    }else if(a.volley && boss){
      glow.position.set(boss.x,boss.y+1.75,1.4);glow.scale.setScalar(a.volley*6);
    }
    shards.forEach((s,i)=>{
      const f=t-5.96-i%4*.04;
      s.visible=a.busy && f>0 && f<1.6;
      if(!s.visible)return;
      s.position.set(331.1+i%6+.5+Math.sin(i*9)*f,12.7-i%3*.42+f*(2+i%4-8*f),1.55);
      s.scale.setScalar((3+i%3)*Math.max(0,1-f*.68));s.rotation.z=i+f*(i%2?5:-4);
    });
    charge.visible=false;
    if(live && boss && a.aim){
      for(const cue of a.volleyTimes){
        if(cue<=a.clock)continue;
        const heat=smooth(1-(cue-a.clock)/.48);
        charge.visible=heat>0;
        const hand=actor.claws[boss.facing>0 ? 1 : 0];
        hand.localToWorld(charge.position.set(2/22,-31/22,0));
        fx.body.worldToLocal(charge.position);
        charge.position.z=1.62;
        charge.scale.set(1+heat*1.35,1+heat*1.6+.15*Math.sin(time*38),1);
        break;
      }
    }
    shardsOfIce.forEach((s,i)=>{
      const b=a.bolts[i];
      s.visible=!!b && !!boss?.king;
      if(s.visible)s.position.set(b.x,b.y,1.63);
    });
    shots.forEach((s,i)=>{
      if(a.busy && ghost.fold>0){
        s.visible=true;
        const x=ghost.x+i*.32;
        const height=x<314 ? 7 : x<328 ? 7.24 : 7.87;
        s.position.set(x,height+.28*Math.sin(i+time*16),1.6);
        s.scale.setScalar(ghost.fold*(3.25-i*.27));
        return;
      }
      const b=a.bolts[i];s.visible=!!b && !boss?.king;
      if(b){s.position.set(b.x,b.y,1.6);s.scale.setScalar(2.4);}
    });
    vents.forEach(({rock,embers,light,flip},i)=>{
      const leap=a.movement===0;
      const x=leap ? (i===0 && a.clock>=timing.leap ? a.target : undefined) : a.marks[i];
      const heat=leap ? (a.clock-timing.leap)/(timing.land-timing.leap) : a.clock/timing.erupt;
      const lifting=!!live && x!==undefined && heat<1;
      rock.visible=light.visible=lifting;
      for(const fleck of embers)fleck.visible=lifting;
      if(!lifting)return;
      rock.position.set(x,pit.floor+.035*Math.sin(time*47)*heat,1.42);
      rock.scale.set(flip*(leap?2.25:1.35),1,1);
      rock.material.color.setScalar(leap ? 1 : 1+heat*1.7);
      light.position.set(x,pit.floor+.06,1.38);
      light.scale.set(leap?4.8:3,1.3+heat,1);
      light.material.opacity=.25+heat*.62;
      embers.forEach((s,j)=>{
        const f=(j*.39+heat*1.8)%1;
        s.position.set(x+flip*(j-2.5)*(leap?.52:.28)*(.6+f*.42),pit.floor+.12+f*(1-f)*(.56+heat*2.7),1.44);
      });
    });
    fires.forEach((s,i)=>{
      s.visible=!!live;
      if(!s.visible || !boss)return;
      if(a.marks[i]!==undefined && a.clock>timing.erupt && a.clock<timing.extinguish){
        s.position.x=a.marks[i];
        s.scale.set(4,14+Math.sin(time*32),1);
      }else if(i<2 && a.wave>=0){
        s.position.x=boss.x+(i?1:-1)*a.wave;
        s.visible=s.position.x>pit.left && s.position.x<pit.right;
        s.scale.set(2.8,2+.25*Math.sin(time*28),1);
      }else s.visible=false;
      s.position.y=pit.floor;
    });
  }
  return {root,update};
}
