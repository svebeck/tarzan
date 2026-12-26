import type {BossIntro} from './boss-intro.ts';
import {alignActorSprites} from './pixel-sheet.ts';
import {snapActor} from './render-scale.ts';
import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import { deathFinish, topple } from './death-art.ts';
import type { YetiFight } from './yeti.ts';

const fur={
  k:'#14132d',d:'#263062',b:'#39559c',m:'#5374bf',a:'#7daade',i:'#ade4fc',
  l:'#d6f6ff',w:'#fffdf9',r:'#c1293b',o:'#ff6432',y:'#ffec7a',t:'#844737',g:'#dc8946',h:'#ffd89d'
};
const smooth=T.MathUtils.smoothstep;
// The same 0.72 tile radius as the projectile, rounded to 16 pixels.
const ball=[
    '...........kkkkkkkkkk',
    '.........kkliiillllllkk',
    '.......kkllwwwwwwwwwlllkk',
    '.....kkillwwwwllwwwwwlllikk',
    '....klllwwwwwwwwwwwllwwlliik',
    '...killlwwwwwwwwwwllllwwlliik',
    '...killwwwwwwwwwwwwllllwwllik',
    '..killwwwwwwllwwwwwwwwllllliik',
    '..kllwwwwllillwwwwwllwwwwlliik',
    '.killwwwllllwwwwwwwwllwwwlliiak',
    '.killwwllwwwwwwwllwwwwwwllliiak',
    'killwwwwwllwwwwwwlliiillllliiaak',
    'killwwwwwwwwwwwwwwllllllliiiiaak',
    'killlwwwwwwwwwwllllllwwllliiiaak',
    'kiillwwwwwwwwlllillwwwwllliiaamk',
    'kiilllwwwwwwwwllllwwwwwllliiaamk',
    'kiillllwwwwwlllllwwwwlllliiiamak',
    'kaiillllwlllllllliilllllliiiaamk',
    'kaiillllllliillllliillllliiaaamk',
    'kaiiilllliiiiillllllllliiiaaammk',
    'kaiiiilliilllllllllllliiiiaaambk',
    '.kaiiiiliilllllllllliiiiaaaambk',
    '.kaaiiilllllllliiiiiiiaaaaammbk',
    '..kaaiiiiilllliiiiiaaaaaaammbk',
    '..kmaaiiiiiiiiaaaaaaaiiaammbbk',
    '...kmaaaaiiaaaaaaiiiiiammmbbk',
    '...kbmmaaaaaiiaaaaaaaammmbbbk',
    '....kbbmmmaaiaaaaaaammmbbbbk',
    '.....kkbbmmmaaaaaammmmbbbkk',
    '.......kkbbmmmmmmmmbbbbkk',
    '.........kkbbbbbbbbbbkk',
    '...........kkkkkkkkkk'
];

// Mountain guardian, left pose in boss-reference.png. Half drawings
// meet at the spine, with separate horns and shoulder tufts.
const face=[
  '..........................kk',
  '.....................kk...kw',
  '.....................klkk.kl',
  '.....................klwwkkw',
  '...................k.kilwwlw',
  '...................klkmlwwww',
  '....................kiilwlww',
  '..................kkkmiilllw',
  '.................kllwwliiill',
  '..................kiiilliiil',
  '...............kkkkkaaiiiili',
  '..............kdddkkiiiiiiii',
  '..............kmbbbdkmaallii',
  '..............kambddkkwwwwll',
  '...............kdabdkliwwwww',
  '............kkkdkddkmmillwww',
  '...........klwwkdbkkddmmilll',
  '..........klwwlkddkkkddkkmaa',
  '..........kllilkdmkrookkdkdd',
  '.........klwilllkdkryoykkdmm',
  '........klwwlialkbkkkkddbmma',
  '.......kllwwliaikbbmmbdbddbb',
  '......klwwliiiaalkbbdddkdddd',
  '......klwlilillwikddkkkddbbd',
  '.....klliiilillwlkdktttkkkkk',
  '.....kliailiiilwlkkhtwhkkkkk',
  '....kliakillillwwkkktwhkkkkr',
  '....kliikllliilwwlkkyghkkkkr',
  '....kliiklliiilwwlkkygkkkrrr',
  '.....kikkliiillwlkkkykkkkrrr',
  '.....kmkkliailwwlkkkkykkrroo',
  '......k.kiaillwllkkkgtkkrooo',
  '........kailllwllkkgthkkrroo',
  '.......kaialllwwllkhtwkkkhhh',
  '.......kmkallllwwlkthhhttttt',
  '........k.kaliilwlakkkkkkkkk',
  '..........kaiiillwiammmbbbbb',
  '..........kmailllwwliiiaaaai',
  '...........kaillllwwlliiilil',
  '...........kmiiailllwllilwll',
  '............kmakallilliillww',
  '.............kmkkiailliailww',
  '..............k.kmailikallwl',
  '................kmaalkkaiill',
  '.................kmik.kkalli',
  '..................kk...kmaii',
  '........................kami',
  '.........................kma',
  '..........................ka',
  '...........................k'
];
const horn=[
  '......kkkkkkkk',
    '....kkhyyyhhggkk',
    '...kghhyhhggtgggk',
    '..kghhggtgggttgggk',
    '.kghgggtgggttttgggk',
    '.khggtttggttktktttgk',
    'kghgttttttkkk.kkkkkk',
    'khggttkkkk',
    'kgtttkk..kk',
    'kgttk...kghk',
    'kggtk...ktgk',
    'khggtk..kggk',
    '.kggttkkggtk',
    '.ktghhgggtk',
    '..ktttggtk',
    '...kkkkkk'
];
const mane=[
  '..............kkkkkkkkkkkkkk',
  '.........kkkkwwwwllllilllllk',
  '.......kkwwwllliiiillliiiill',
  '.....kkwwwwwwwwlliiwwlliiill',
  '....kwwwwllwwwwwlllllliillii',
  '...kwwwwliillllliililiiiaaii',
  '..kllwlliilwlliililiiaiammai',
  '.klwwlilllwwliaillliaammaami',
  'kllwlilwllliiiallliammbmaama',
  'kklliilllliiiaillliammmbmmaa',
  'klliaililliaaailliammbbbmmaa',
  'klialiilliaaaailiaambbbbmmaa',
  'klikiiillaamaaiiammbbbbbmmma',
  'kakialilaamamaaiammbbbdbbmmm',
  'kkkaailiammbmamambbbbdddbbmm',
  'k.kammikambbbbmmbbbbdddddbbm',
  '..kammkkmbbbbbbbbbdddbdddbbb',
  '...kmkkkbbdbbbbbdddbbbbbbdbb',
  '....k.kbbddbbbbdddbbbbbbbbdb',
  '.....kbbddbbbbdddbbbmmmaabbb',
  '.....kbddbbbbdddbbbmmaaiimma',
  '.....kdddbbbbddbbbmmmaiillii',
  '.....kddbbbbbdbbbmmaaillllil',
  '.....kdbbbbbdbbbmmaailllliii',
  '.....kdbbbbbbbbmmaaalllliiia',
  '.....kbbbbbbbmmaaailllliiaaa',
  '.....kbbbbbmmmaaailllliiiaia',
  '.....kbbbbmmmaailllliiaaiill',
  '.....kbbbmmaaaillliiiaaillll',
  '.....kbbmmaaailliiaaaillllli',
  '.....kbmaaailliiaaaillllliia',
  '......kmailliiaaaiillllliiam',
  '......kaiilliiaailllliiaaamm',
  '......kaiilliaamilliiammbbmm',
  '......kailliaamiliaammbbbbbm',
  '......kaiiiammiiiaammbbdddbb',
  '......kammiamiiiaambbdddbbbb',
  '......kmmaammiaaambbddbbbmmm',
  '......kmmaammmaambbdbbbmmaai',
  '......kmmmmmbmaabbdbbmmaaiil',
  '.......kmmmbbmmbbdbmmaaiilll',
  '.......kbmbbbmbbbbmmaailllli',
  '.......kbbbbdbbbbmmailllliia',
  '........kbbddbbbmaaililiiaaa',
  '........kbbddbbmaaiiiliiaaim',
  '.........kdddbmaaiiaiiiammai',
  '..........kkkamaiiamaiimmbma',
  '.............kmammmbmaambbmm',
  '..............kmmbbbmbbbdbbm',
  '...............kbbdbkbbddkbb',
  '................kdk..kdk..kb',
  '.................k....k....k'
];

const foot=[
    '......kkkkkkkkkkkk',
    '....kklliiammaaiiakk',
    '...killliaaaaammabbdk',
    '..killiaiamabammabbdk',
    '.kwwlliiaiammbbmbbbdk',
    '.kwlliiaiammbdbabbbdk',
    'kliliiaaiammddbambbdk',
    'kliiaiaaammdbbdbbbbdk',
    'kiliaammambdbbbdbbbdk',
    'kiamammbbbdbbbdddbbdk',
    'kiammbddbbddbddddbddk',
    'kmbbbdddbdddddbddddk',
    '.kbdkddbdddddbbbdddk',
    '..kkdbbbdbbbdbbbbddk',
    '...kbbmmmbbbmmmmmbddk',
    '..kbmaaaambbaaaambbdk',
    '.kbmaammmbdbmmmbbbbdk',
    'kdbbmmmbbddbbbbddbbddk',
    'kdddbdddbbbddddddbbddk',
    'khhkdddkdddbddkhkdddk',
    'khggkkkhhkkddkhhgkddk',
    'kthgkkhhgtkkkthggkddk',
    'kktgkktggtkkkktgtkkk',
    '.kktk.kktgk...ktk',
    '...kk...kkk....k'
];
const sleeve=[
    '........kkkkkkkkkk',
    '.....kkklllwwwllllkk',
    '....klwwwwwwllllliilkk',
    '..kklwwwwllwwwwwlliliik',
    '.klwwwwlllwwllwlliiiliik',
    '.kwwwllliwllillliialliik',
    'klwwlllillliilliiialllik',
    'kwlliiillliialiiiaaiiiak',
    'klliwillliiailiiaaaiiamk',
    'klilwlliiiailiiamiaiiamk',
    'kilwlliilialiiaamiiiaambk',
    'kilwlillialiiiamaiiamambk',
    'killliiiialiiammiiamambbk',
    'kililiiiaaiiammaiamabbdbk',
    'kliiiiiaamiiambmammabbddk',
    'kliaiiaamiiammbmambbdddk',
    'kiamiiamamammbbmbbbddbdk',
    'kamiiammbmmmbdbbbdddbdk',
    'kmaiammbbmabdddbbdbbddk',
    '.kaamdbdbmbdddkkdbdddk',
    '.kamdddkbbdddk..kdddk',
    '.kmbddk.kdddk....kkk',
    '..kbdk..kbkk',
    '...kk...kk'
];
const fist=[
    '......kkkkkkkkkkk',
    '....kkiaiiiamaiiakk',
    '...kiilliaaamammbbbkk',
    '..kimaiiaaaammmmbbbbdk',
    '.kmbbaammammbbbbbbdddk',
    '.kmabmmmbbbbbbbddbbddk',
    'kmbbdbbddbbddbbbddbddk',
    'kdbbbddbdbbbbdbbbdbddk',
    'kbmmbdbmbdbbbdbbbdbddk',
    'kbaambbmmbdmmmbdbmmddk',
    'kmmmbbaamdbmaambbmbbdk',
    'kbbbdbmmmbdbmmbdbbbbdk',
    'kdddbdbbbddbbbbddbdddk',
    'kdddkdddddkkdddkhggkdk',
    '.khhkkhhgkkhhgkthgtkk',
    '.khhgkhhgtkthgtktgtk',
    '.kghtkthgtkkhgtkkgk',
    '..khtkktggkktgtk.kk',
    '..kgtk.ktgk.kgtk',
    '...kk...ktk..kk',
    '.........kk'
];

export function yetiArt() {
  const {group,body,materials,piece}=pixelRig(fur);
  // Pelvis and thighs stay behind the moving upper coat.
  const haunch=[
    '......kkkkkkkkkkkkkkkkkkkkkkk',
    '....kkiaaiiaaaaaaaaammaabbbbb',
    '...kiaiiiaaammaaaambbbbmbbbbb',
    '..kiaaaiiammbmaammbbbbbbdbbdd',
    '.kaiiaiaammbbmaambbbbbddddddd',
    '.kaiiaiaambbbmambbbbbdddbdddd',
    'kaiiiamammbbmaambbbbbbdbddddk',
    'kaiiaammbbbmmammbbbbbdddddkkk',
    'kiiaambbbbbmammmbbbddddddk...',
    'kaammbbbbbmambdbbbdddddkk....',
    'kmmmbbdbbammbddbbdddddkk.....',
    'kmbbbddmbbbdddbbdddddk.......',
    '.kbbddmbbbddddddddddk........',
    '..kkdbbbdddddddddddk.........'
  ];
  const arms:{arm:T.Mesh;hand:T.Mesh;side:number}[]=[];
  for(const side of [-1,1]) {
    piece(haunch,0,34,-.01,29).scale.x=-side;
    piece(foot,side*17,25,0,11).scale.x=-side;
    piece(mane,0,78,.04,28).scale.x=-side;
    piece(sleeve,side*25,72,.06,12).scale.x=-side;
    const arm=piece(sleeve,side*27,66,side===1 ? .08 : .12,12,10);
    arm.scale.x=-side;
    const hand=piece(fist,side*37,26,.21,11,10);
    hand.scale.x=-side;
    arms.push({arm,hand,side});
  }
  const head=piece(face.map(r=>r+[...r].reverse().join('')),-6,102,.16,28);
  for(const side of [-1,1]) {
    const curl=piece(horn,side*11,-10,-.01,19);
    curl.scale.x=-side;
    head.add(curl);
  }
  const orb=piece(ball,0,0,0,16,16);
  orb.name='yeti-snowball';
  group.add(orb);
  alignActorSprites(body);
  const finish=deathFinish(body);
  return {group,update(fight:YetiFight|null,time:number,acc:number,intro?:BossIntro) {
    group.visible=!!fight?.boss.visible;
    if(!fight || !group.visible) return;
    const {boss,windup,lift,recovery,shot}=fight;
    const breath=Math.sin(time*3.1),raise=intro ? intro.pose : smooth(windup,0,.8) || smooth(lift,0,1) || smooth(recovery,.48,1);
    // For a line drive he draws back to his shoulder, bracing the other
    // hand against the snowball before extending to the same release point.
    const brace=fight.fastball ? smooth(windup,0,.4)*(1-smooth(windup,.68,1)) : 0;
    const snap=Math.sin(Math.PI*recovery);
    const leap=intro ? 1-intro.landing : 0;
    body.position.set(boss.x+leap*1.35,boss.y+leap*(6-2*leap),1.05);
    body.rotation.z=0;
    if(!boss.hearts) topple(body,boss,1.45,.95);
    snapActor(body);
    head.position.set(Math.round(-6+3*raise-4*snap-2*boss.hitFlash)/22,Math.round(102+1.6*breath+2*raise-(fight.resting?9:0))/22,.16);
    for(const {arm,hand,side} of arms) {
      const leading=side===-1;
      const hx=Math.round(leading ? -42-12*snap-10*Math.sin(raise*Math.PI)+17*brace : 39+5*raise-47*brace);
      const hy=Math.round((leading ? 25+64*raise+15*snap-30*brace : 25+(intro ? 64 : 12)*raise+5*snap+22*brace)+1.7*breath-(fight.resting?7:0));
      hand.position.set(hx/22,hy/22,.21);
      arm.position.set(Math.round((side*27+hx)/2)/22,Math.round((57+hy)/2)/22,arm.position.z);
    }
    orb.visible=!!shot || windup>0;
    if(shot) {
      orb.position.set(shot.position.x+shot.velocity.x*acc,shot.position.y+shot.velocity.y*acc,1.75);
      orb.rotation.z=Math.floor(shot.age*8)*Math.PI/2;
    } else if(windup) {
      // Follow the wrist and meet the physics launch point.
      const hand=arms[0].hand.position,angle=body.rotation.z;
      const x=boss.x+body.scale.x*(hand.x*Math.cos(angle)-hand.y*Math.sin(angle));
      const y=boss.y+body.scale.y*(hand.y*Math.cos(angle)+hand.x*Math.sin(angle))+.42;
      const release=fight.release,blend=smooth(windup,.76,1);
      orb.position.set(T.MathUtils.lerp(x,release.x,blend),T.MathUtils.lerp(y,release.y,blend),1.75);
      orb.rotation.z=0;
    }
    for(const mat of materials) if(mat!==orb.material) mat.color.setScalar(1+boss.hitFlash*3.5);
    finish.enemy(boss);
  }};
}
