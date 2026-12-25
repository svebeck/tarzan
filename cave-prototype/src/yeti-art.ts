import {snapActor} from './render-scale.ts';
import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import { deathFinish, topple } from './death-art.ts';
import { BOULDER_RADIUS, type YetiFight } from './yeti.ts';

const fur={
  k:'#14132d',d:'#263062',b:'#39559c',m:'#5374bf',a:'#7daade',i:'#ade4fc',
  l:'#d6f6ff',w:'#fffdf9',r:'#c1293b',o:'#ff6432',y:'#ffec7a',t:'#844737',g:'#dc8946',h:'#ffd89d'
};
const smooth=T.MathUtils.smoothstep;
const ball=[
  '.....kkkk.....','...kkiillkk...','..kilwwwwllk..','.kilwwlllilik.',
  '.klwwliiilllk.','kiwwllllllliik','klwllliillliak','killllliiillak',
  'kaillliilliaak','.kailillliaak.','.kmiaiiiiaamk.','..kmaaaammbk..',
  '...kkmbbbkk...','.....kkkk.....'
];

// Each half of the mane has a ragged silhouette around the darker chest.
const mane=[
  '......kkk......','....kkwwlkk....','..kkwwwwlllkk..','.kwwwlllillllkk',
  'kwwllllllliiill','klllliliiliiaii','.klliiiliiaiaaa','kiliiaailiaamaa',
  'kliaaamailammad','kiiammbmaammbdb','kaammbbbaabbdbb','kambbbddmmbbbbb',
  '.kmbbdkdbbbbbaa','..kbdbkkdbbbaii','..kdbk.kbbaaill','...kk..kbaiilll',
  '......kmaillili','......kailiilaa','.....kmaiiiaiam','.....kmiaamamma',
  '......kabmbabmm','......kbmbbbdbb','.......kkdbbbdd','.........kkkddd'
];
const face=[
  '...........kk..kk........','..kk.....kkwwkkllkk...kk.',
  '.khk...kkwwwwwwwlllkk.kgk','kghk..kwwlwwwllwwwwwlkghk',
  'kthgkkwwllwwlilllwwwlkgkk','ktgghklliwlliiililwikhtk.',
  '.ktggtkiaiiiaaiaaiikgtk..','..kkttkmbbmiimmbbmakkk...',
  '...kkabbddkbbkddbbmaik...','...kibkkkddkkddkkkbailk..',
  '..klabkoyrkkkkryokbaiilk.','..kiamdkkrdbbdrkkdmaiaik.',
  '.kliaamdbkddddkbdbmailak.','..kliabdkbkkkkbkdbaaiiak.',
  '.kiiawkkddddddddkkwiamak.','..kamwhkkkkkkkkkkhwammk..',
  '.kambhwkwwwkkwwwkwhbmak..','..kambwkkrkkkkrkkwbmak...',
  '...kbabdkrrrrrrkdbaabk...','....kmaabddddddbaaimk....',
  '.....kaiiiaaaaiiliak.....','....kmiiliaiaailiaak.....',
  '.....kaiaamiamiiaak......','......kbmkbaakbmak.......',
  '.......kk.kmk.kkk........','...........k.............'
];
const foot=[
  '...kkkkkkkk..','..kiiaamaabk.','.kliaaamabbk.','kliiamabdbbk.',
  'kimaambbbddk.','.kamabddddbk.','..kbbdkkddbk.','.kdddbbbbbbk.',
  'kkbbbmmmbbdk.','khbkhbkhabdk.','kthkthkthddk.','.kkkkkkkkkkk.'
];
const sleeve=[
  '...kkkkkk...','..klwwwwlkk.','.klwwwwlllik','klwwlllliiik','kwlliiiliiak',
  'kliliiaiaaak','kliiaamaambk','kiaamabaabdk','kaammbbmbbdk','kmbbbdddbbdk',
  '.kmaailiaabk','.kiilllliamk','klliliiliabk','kliaiaaambbk','kaammambbdk.',
  '.kmmabbbbk..','..kkbbbbk...','....kkkk....'
];
const fist=[
  '...kkkkkk...','..kailiaakk.','.kiaaaammbk.','kmmmbbbbbdk.',
  'kdbbddbddbdk','kbbmmkmbkmbk','kdbbbkbbkbbk','.kdddkddkddk',
  '.khgkkhgkhgk','..ktk.ktkktk','...k...k..k.'
];

export function yetiArt() {
  const {group,body,materials,piece}=pixelRig(fur);
  body.scale.setScalar(2.45);
  const arms:{arm:T.Mesh;hand:T.Mesh;side:number}[]=[];
  for(const side of [-1,1]) {
    const boot=piece(foot,side*7,12,0,6,0);
    boot.scale.x=-side;
    const half=piece(mane,0,32,.04,15,0);
    half.scale.x=-side;
    const arm=piece(sleeve,side*11,27,side===1 ? .08 : .12,6,4);
    const hand=piece(fist,side*15,12,.21,6,5);
    hand.scale.x=-side;
    arms.push({arm,hand,side});
  }
  const head=piece(face,-2,42,.16,12,0);
  const orb=piece(ball,0,0,0,7,7);
  orb.name='yeti-snowball';
  group.add(orb);
  orb.scale.setScalar(BOULDER_RADIUS*22/7);
  const finish=deathFinish(body);
  return {group,update(fight:YetiFight|null,time:number,acc:number) {
    group.visible=!!fight?.boss.visible;
    if(!fight || !group.visible) return;
    const {boss,windup,lift,recovery,shot}=fight;
    const breath=Math.sin(time*3.1),raise=smooth(windup,0,.8) || smooth(lift,0,1) || smooth(recovery,.48,1);
    // For a line drive he draws back to his shoulder, bracing the other
    // hand against the snowball before extending to the same release point.
    const brace=fight.fastball ? smooth(windup,0,.4)*(1-smooth(windup,.68,1)) : 0;
    const snap=Math.sin(Math.PI*recovery);
    body.position.set(boss.x,boss.y,1.05);
    body.rotation.z=.075*snap-.045*raise-.08*boss.hitFlash;
    if(!boss.hearts) topple(body,boss,1.45,.95);
    snapActor(body);
    head.position.set((-2.6+raise-1.6*snap)/22,(41.5+.65*breath+raise)/22,.16);
    head.rotation.z=-.1*raise+.11*snap;
    for(const {arm,hand,side} of arms) {
      const leading=side===-1;
      const x=leading ? -17-5*snap-4*Math.sin(raise*Math.PI)+7*brace : 16+raise*2-19*brace;
      const y=leading ? 10+26*raise+6*snap-12*brace : 10+5*raise+2*snap+9*brace;
      hand.position.set(x/22,(y+.7*breath)/22,.21);
      const dx=hand.position.x-arm.position.x,dy=hand.position.y-arm.position.y;
      arm.rotation.z=Math.atan2(dx,-dy);
      arm.scale.y=Math.hypot(dx,dy)*22/13;
      hand.rotation.z=leading ? -raise*2.7+snap*.7 : .1*breath;
    }
    orb.visible=!!shot || windup>0;
    if(shot) {
      orb.position.set(shot.position.x+shot.velocity.x*acc,shot.position.y+shot.velocity.y*acc,1.75);
      orb.rotation.z=shot.age*8;
    } else if(windup) {
      // Follow the rotating wrist and meet the physics launch point.
      const hand=arms[0].hand.position,angle=body.rotation.z;
      const x=boss.x+body.scale.x*(hand.x*Math.cos(angle)-hand.y*Math.sin(angle));
      const y=boss.y+body.scale.y*(hand.y*Math.cos(angle)+hand.x*Math.sin(angle))+.42;
      const release=fight.release,blend=smooth(windup,.76,1);
      orb.position.set(T.MathUtils.lerp(x,release.x,blend),T.MathUtils.lerp(y,release.y,blend),1.75);
      orb.rotation.z=-raise;
    }
    for(const mat of materials) if(mat!==orb.material) mat.color.setScalar(1+boss.hitFlash*3.5);
    finish.enemy(boss);
  }};
}
