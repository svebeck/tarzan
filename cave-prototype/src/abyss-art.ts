import * as T from 'three';
import {deathFinish,topple} from './death-art.ts';
import {alignActorSprites} from './pixel-sheet.ts';
import {pixelRig} from './forest-enemies.ts';
import {demonTiming as timing,pit,throneX, type Abyss} from './abyss.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import {smooth} from './tomb.ts';

const twin=(half:string[])=>half.map(r=>r+[...r].reverse().join(''));
function throne(){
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
  group.position.set(throneX,13,.4);
  group.scale.set(2,2,1);
  return group;
}

// The volcanic skull and cracked breastplate share a central seam.
const skullPixels=twin([
  '.kk...............................',
  'kfk...............................',
  'kggk..............................',
  'kfjfk.............................',
  'ksgmgk............................',
  'ksfjjfk...........................',
  'knufmgfk..........................',
  'knsufgguk.........................',
  'knnsufgfuk........................',
  'knnnufmguk........................',
  'ksnnsufgguk.......................',
  'kfsnnsufgguk......................',
  'kgfsnnufmgfuk.....................',
  'kufgsnnufggfuk.................kk.',
  '.knfgusnnufgguuk........kk.....krk',
  '.knnufuunnufmgguk......kffk...krok',
  '.knnnggfunnufgmgguk....kuguk.krooy',
  '.kssnnggfunnufmgfgkk..knggfkkrooyy',
  '.kugsnnufgfunnufgggfkkkngggukrooyw',
  '.kffusnnufgfunnnuufmgguuffuknRoyyw',
  '.kffuunnuufgfunnnnnufmgfuunknRoyyw',
  '..kffuunnnuuffuunnnnnuuffuuknuRoyo',
  '...kufggunnnnnuufgunnnsuunuknfRoyR',
  '....kufffguunnnnnuuffunnnuuknfRooR',
  '......kkuuffffuuuuuuuuuuunuknfRooR',
  '.........kknnnuuuuuuuuufffuknuRooR',
  '..........kknnnnnnnuuuffggfkknRooR',
  '............kknffuuffggffuuukknRoR',
  '.............kufggfffuuukkknnnkkRR',
  '.............kggfuunnkRRorkknnnkkR',
  '............kgguunnnnkoyyyoRkknnkk',
  '............kguunnnuuukRRoyyoRkkkn',
  '...........kguunuffggfuukkrrRrkknn',
  '...........kfnnufggfffuffguukkkknn',
  '..........kfnnufffuuknnnuffffuuknn',
  '.........kfnnuffnkkRRrknnnufffuukn',
  '.........kknuffknRoooyyoRkknnuuukk',
  '..........kkuknrooywwwyyyoRkkknnku',
  '...........kkufknRoooyyyyyoRkkknuf',
  '...........kgggukkkRRrroooorkkknfg',
  '..........kggfuunuuukkkkrrrkkknuff',
  '..........kuunnnufggfuukkkknnnufgn',
  '.........kknnnkuuffggffuuukknnugkn',
  '..........kk..knnnkufffgggukknkfuk',
  '...............knnnnkkknuuffukkghk',
  '...............knnuuklhhkknnkkhwhk',
  '..............knnuukkwhhkkllkkwhhk',
  '...............knnnkkwhhkklhkkwhhk',
  '...............knnukkwhlkrlhkrwhlk',
  '................knnuukhlkrrlkrkhlk',
  '................knnukhlkrrRkrRklkr',
  '................knnukhlkRRrooRkkrR',
  '................knnuklkRRroooRkror',
  '................knnukkrRrooyyooooR',
  '................knnukkrRoooyyyoyoR',
  '.................knnnkkRoooyyyyyyo',
  '.................knnnuukRoooyyyyyo',
  '.................knnngfkkrRoooooyy',
  '..................kknnugfukkrRoooo',
  '....................kknnufggukkkrr',
  '......................kknnnuffgggg',
  '........................kknnnuffff',
  '..........................kkknnnuu',
  '............................kkknnn',
  '...............................kkk'
]);
const lowerJaw=twin([
  '.hk..............',
  'whk..............',
  'whk..............',
  'whlk......hk.....',
  'klhlk....khk...hk',
  'klhhk..hkwhk..khk',
  'kgllhk.hlhlkhkwhk',
  'kfglhkklhlllhlhlk',
  'kunkkkkllllllkkkn',
  'kknnuukkkkkkknggg',
  '.knnnuffuuuffggff',
  '.kknnnnuffffuuuuf',
  '...knnnuunnunnnuf',
  '....kknnnununnuff',
  '......kknnnnnnuuf',
  '........kkknnnuuf',
  '..........kknnnuf',
  '...........kkknnu',
  '.............kknn',
  '...............kk'
]);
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
const talons=[
    '.........kk',
    '.........kgk',
    '........kggk',
    '........kfgfk',
    '........kufgk',
    '.......knufgfk',
    '.....kkknnufgk',
    '....kfgknnufgfk....kk',
    '...kfggfknnufgfkk.kgk',
    '..kfggffunnufggffkgfk',
    '.kfggfuunnnnuffgggfuk',
    '.kffuunnnkrknnufffuuk',
    'kffuunnnkroRkkknnuuk',
    'kfuunnnkRoyooRkknnnk',
    'kuunnnkRoyyyoorRknnk',
    'kuunnkrRooooRoroRknk',
    'knnnkrRorrRkkkkorknk',
    'knnukRrknrknnnkrknuk',
    'knnukrknnnnnuffkkuuk',
    'knnnknnnuuuffffuufuk',
    'knnnnnnnnufffuuuufuk',
    '.knnnnnnnuuuunnnufk',
    '.knnnnnnnnnnnnnnuk',
    '.knnnnuuuunnnnnuuk',
    '..knuffffuunnnnuk',
    '..kuffggggffuunuk',
    '..kuuffuufggffuuk',
    '..knuuunnuuffuunk',
    '..knnnnnnnnnuunnk',
    '.knnnnknnknnnnnnk',
    '.knnnkRkkRknnnnnuk',
    '.knnkrRrRorknnnnuk',
    'knnkrRooRorRknnnuk',
    'knnkrrokkrRrknnnuuk',
    'knnkrRknnkrknnuufuk',
    'knnnknnuunnnnuufffk',
    'knnnnufffuuffggfffk',
    'knnuuffggffggfffuuk',
    'kfuuffufffufffuffuk',
    'kggffuknffuknufffuk',
    'kfggfukkgfukkkuffuk',
    'kuffuklkkuuklhkkfuk',
    'kuukkhlkkhkklwhkkuk',
    'knkwhhlkwhlklwhlkkk',
    'kkwhllkkwhlkkwhlk',
    '.khlkk.khlk.khlk',
    '.klk...klk..klk',
    '.kk....kk...kk'
];
const membrane=[
  '.......................................................kk...',
  '......................................................klk...',
  '.....................................................klhk...',
  '....................................................klhlk...',
  '...................................................kglhlk...',
  '..................................................kfglllk...',
  '.................................................kffglllk...',
  '................................................kffgggllk...',
  '...............................................kfffgffglk...',
  '.............................................kggffuuffgfk...',
  '..........................................kggggffffuuuffk...',
  '........................................kggggffffuuuuunuk...',
  '.....................................kgggggffffuuunnnnnuk...',
  '...................................kgggfffffffuuunnnnnunk...',
  '..................................kgggfffffuuunnnnnnnuuuuk..',
  '................................kgggfffffuuunnnnnnkrrknuuk..',
  '...............................kggfffffuuunnnnnnkrRRrknuuk..',
  '..............................kggfffffuuunnnnnnkrRRRrknuuk..',
  '.............................kgggffffuuunnnnnkkrRRRRrknuuk..',
  '............................kggffffuuunnnnnkrrkrRRRRrknuuk..',
  '...........................kggffffuuunnnnnkrRrknrrRRRrknuuk.',
  '..........................kggffffuuunnnnkrrRRrknrrRRRrknuuk.',
  '.........................kggffffuuunnnnkrRRRrrknrrrRRrknuuk.',
  '........................kggffffuuunnnkrRorRrrknrrrrRRrknuuk.',
  '.......................kggffffuuunnnkrRrokRrrknrdrrrRrknuuk.',
  '......................kggffffuuunnnkrRrrkrRrrknrddrrRrknuuk.',
  '.....................kggffffuuunnnkrRrrkkRrrrknrdddrRrknuuk.',
  '....................kggffffuuunnnkrRrrkkrrRrrknrdddrRrknuuk.',
  '....................kggffffuuunnnkrRrrknkrrRrrknrdddrRrknuuk',
  '...................kggffffuuunnnkrRrrknkrrRRrrknrdddrRrknuuk',
  '..................kggffffuuunnnkrRrrknkrrrRRrrknndddrrrknuuk',
  '.................kggffffuuunnnkrRrrknkrrdrRrrrknndddrrrknuuk',
  '................kggffffuuunnnkrRrrknkrrrdrRrrrknndddrrrknuuk',
  '...............kggffffuuunnnkrRrrknkrrrddrrRrrknnndddrrknuuk',
  '..............kggffffuuunnnkrRrrknkrrrdndrrRrrknnndddrrknuuk',
  '.............kggffffuuunnnkrRrrknkrrrddndrrRrrknnndddrrknuuk',
  '............kggffffuuunnnkrRrrknkrrrdndndrrRrrknnnnddrrknuuk',
  '...........kggffffuuunnnkrRrrknkrrrddnnddrrRrrknnnnnddrknuuk',
  '..........kggffffuuunnnkrRrrknkrrrddnnnddrrrrrknnnnnnddknuuk',
  '.........kggffffuuunnnkrRrrknkrrrddnnnnddrrrrrknnkkknnnknuuk',
  '........kggffffuuunnnkrRrrknkrrrddnnnnndddrrrrkk...kknnknuuk',
  '.......kggffffuuunnnkrRrrknkrrrddnnnnnndddrrrrk.....kknknuuk',
  '......kggffffuuunnnkrRrrknkrrrddnnkkkkknnddrrrk......kkknuuk',
  '.....kggffffuuunnnkrRrrknkrrrddnnkk....kknnddrk.......kknuuk',
  '....kggffffuuunnnkrRrrknkrrrddnnk.......kknndrk........knuuk',
  '...kggffffuuunnnkrRrrknkrrrddnnk.........kknndk.........knuk',
  '...kggffffuuunnnkrRrrknkrrrddnnk...........kknnk.........knk',
  '...kggffffuuunnnkrRrrknkrrrddnnk.............kknk.........kk',
  '...kggffffuuunnnkrRrrknkrrrddnnk...............kk..........k',
  '...kggffffuuunnnkrRrrknkrrrddnnk............................',
  '...kggffffuuunnnkrRrrknkrrrddnnk............................',
  '...kggffffuuunnnkrRrrknknnnddnnk............................',
  '....kuuuuunnnnnnkrrrkkknnnnnnnnk............................',
  '....knnnnnnnnnnknnnk..kknnnnnnnk............................',
  '....kkkkkkkkkkkkkkk.....kkkkkkkk............................'
];

function hunger(){
  const {group,body,piece,materials}=pixelRig();
  const wings:T.Mesh[]=[],claws:T.Mesh[]=[];
  for(const sign of [-1,1]){
    piece([
      '........kkkkkkkkkk',
    '.....kkkufguuuunnnkk',
    '...kkffggffuuunnnnnkk',
    '..kffgggfffuuunnnnnukk',
    '.kffggffffuuunnnnufffuk',
    '.kfggfffuuunnnuuffffuuk',
    'kffggffuuunnnuffggffunk',
    'kfffffuuunnnuuffffuuunk',
    'kffuuuuunnnuuuuuffuunnk',
    'kuuuuunnnnnnnuuuuuunnk',
    'knnnnnnnnnnnnnnnnnnkk',
    'knnnnnnnnnnnnnnnnnkk',
    'knnnnnnnnnnnnnnnkk'
    ],sign*14,71,.025).scale.x=sign;
    const wing=piece(membrane,sign*16,71,0,2,17);
    wing.scale.x=sign;
    wings.push(wing);
    const claw=piece(talons,sign*31,68,.07,9,7);
    claw.scale.x=sign;
    claws.push(claw);
  }
  piece(carapace,0,carapace.length,.04,32);
  const skull=piece(skullPixels,0,108,.10,34);
  const jaw=piece(lowerJaw,0,61,.11,17);
  alignActorSprites(body);
  return {group,claws,pose(t:number,wind:number,talk:boolean,hit:number,move:number,side:number,rest=false){
    const breathe=Math.sin(t*4);
    const crouch=move===0 ? wind : 0;
    const raise=move===2 ? wind : 0;
    skull.position.y=(108+Math.round(2*breathe-wind*7+raise*12-crouch*5-(rest?11:0)))/22;
    jaw.position.y=skull.position.y-(50+Math.round(talk?4+4*Math.sin(t*20):wind*5))/22;
    wings.forEach((wing,i)=>{
      const sign=i?1:-1;
      wing.rotation.z=sign*(.09+.13*Math.sin(t*3)+.36*wind-.76*crouch);
      const cast=move===1 && side===sign ? wind : 0;
      claws[i].position.y=(68+Math.round(raise*17-crouch*12-(rest?21:0)))/22;
      claws[i].rotation.z=sign*(.29+(move===1 ? 1.15*cast : .97*wind+.74*raise-.83*crouch));
    });
    for(const m of materials)m.color.setRGB(1+hit*5+wind*.9,1+hit*2,1+hit*2);
  }};
}

export function abyssArt(texture:T.Texture){
  const root=new T.Group(),seat=throne(),actor=hunger();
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
    const wind=a.busy ? ghost.jump*(1-ghost.fall) : a.round%3===0 ? smooth(a.clock/timing.leap)*(1-smooth((a.clock-timing.land+.28)/.28)) :
      a.round%3===1 ? smooth(a.clock/.6)*(1-smooth((a.clock-1.9)/.45)) : smooth(a.clock/.99)*(1-smooth((a.clock-timing.erupt+.18)/.18));
    const fallen=a.demon && !a.demon.hearts && a.demon.visible ? a.demon : undefined;
    actor.group.visible=a.busy ? ghost.scale>0 : !!live || !!fallen || !!waiting;
    actor.group.rotation.z=0;
    if(!fallen)death.reset();
    glow.visible=!!live || a.busy && t>1.55 || a.volley>0;
    if(actor.group.visible){
      const size=a.busy?ghost.scale:1;
      actor.group.scale.set(size,size,1);
      actor.group.position.set(a.busy?ghost.x:a.demon!.x,a.busy?ghost.y:a.demon!.y,.76);
      actor.pose(time,entrance || wind,talking || entrance>.6,a.busy?0:a.demon!.hitFlash,entrance ? 2 : live ? a.round%3 : -1,a.demon!.facing,!!live && a.resting);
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
    shots.forEach((s,i)=>{
      if(a.busy && ghost.fold>0){
        s.visible=true;
        const x=ghost.x+i*.32;
        const height=x<314 ? 7 : x<328 ? 7.24 : 7.87;
        s.position.set(x,height+.28*Math.sin(i+time*16),1.6);
        s.scale.setScalar(ghost.fold*(3.25-i*.27));
        return;
      }
      const b=a.bolts[i];s.visible=!!b;
      if(b){s.position.set(b.x,b.y,1.6);s.scale.setScalar(2.4);}
    });
    vents.forEach(({rock,embers,light,flip},i)=>{
      const leap=a.round%3===0;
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
