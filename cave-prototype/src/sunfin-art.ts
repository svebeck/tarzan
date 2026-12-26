import {pixelRig} from './forest-enemies.ts';
import {palette} from './pixel-palette.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

// Three silhouettes share the same belly pivot. Keep the eye on the pixel grid
// through the arc instead of rotating the swimming pose.
const swim=[
  '..........kkkkk',
  '...........kLllkk',
  '........kkkkalallk',
  '......kkllalakkTaak',
  '......kTaakkkkekkkkk',
  'kk.....kkkyygeeereekk',
  'kekk...kgyygerrkkkkrek',
  '.krekkkygeeyyekwwkkkrk',
  '..kreRgyyegyyekwkWkkryk',
  '...kRReegerrrrkwwkkkywk',
  '..krrekBRkkkkReewwwkkwk',
  '.krekk.kkrreeeknwwwwwk',
  'krkk...kReerRknnnnnkk',
  'kk.....kkkkkkkkkkkk'
];
const rise=[
  '........kkkk',
  '........kLllkk..kkkkk',
  '.........kaallkkgeeeek',
  '......kkkkTaakyyekkkkek',
  '.....klllaakyyeekwkkkek',
  '....kTaakkyegyyekwkwkyk',
  '.....kkkyyygeeeekwwkkyk',
  '....kllkgeegyyereewwwkk',
  '...kTakyeeyyeerrwwwwkwk',
  '...kkkgeyeerkkrnwwwwwk',
  '.....kReeRkerekpnnnkk',
  '.....kRRRkreerkpkkkrk',
  '...kkkrkkkreRkkk.kekk',
  '..keerkk.kRkk....kkk',
  '.kerkkrk.kk',
  'krkk.krk',
  'kk..krk',
  '....krk',
  '....kk'
];
const dive=[
  '....kk',
  '....kek',
  '.....krk',
  '.....krk..kkk',
  '..kkkkrkk.kllkk',
  'keerRkReekkkallkkk',
  '.kkkkkeyyegykklaalk',
  '......kgyegyyeekkTak',
  '......kReyygeyygekkk',
  '....kkkReeyygeggerek',
  '....krekkyeerekkkkrk',
  '.....kreekerekwkkkrek',
  '......kRRkwerkwkwkryk',
  '.......kkknwwkwwkkyk',
  '..........knnwwwyyk',
  '...........kknkkwk',
  '.............kk.kk'
];

export function sunfinModel(){
  const {group,piece,materials}=pixelRig(palette);
  const finish=deathFinish(group);
  const poses=[piece(swim,-13,8,0),piece(rise,-12,9,0),piece(dive,-11,11,0)];
  const fin=piece(['..kkkk','.keerk','kerrk','kkkk'], -6,-2,.02);
  const bubbles=[0,1,2,3].map(()=>piece(['.tt.','tWlt','tlat','.tt.'],0,0,.03));
  const foam=piece(['....ww...w...ww...','..lwww..lww.wwll..','llttttlltttlttttll'], -9,0,.04);
  return {group,update(enemy:PatrolMonster|null,_time:number,acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const breach=enemy.breach!;
    group.position.set(enemy.x,enemy.center.y,1.1);
    group.scale.x=enemy.facing;
    group.rotation.z=enemy.facing*Math.PI*fallPose(enemy.collapse);
    const warning=enemy.hearts>0 && breach.wait>0;
    const pose=enemy.hearts && (enemy.breachSpeed>3 || warning && breach.wait<.22) ? 1 :
      enemy.hearts && enemy.breachSpeed< -3 ? 2 : 0;
    poses.forEach((frame,i)=>frame.visible=i===pose);
    fin.visible=pose===0;
    fin.position.y=enemy.hearts && Math.sin(enemy.stride)>.2 ? 0 : -2/22;
    const lip=Math.round((breach.surface-enemy.center.y)*22);
    foam.visible=warning;
    foam.position.y=(lip+3+Math.round(Math.sin(breach.wait*24)))/22;
    bubbles.forEach((bubble,i)=>{
      bubble.visible=warning;
      if(!warning)return;
      const t=((.65-breach.wait+acc)*2.5+i/4)%1;
      bubble.position.x=(i*4-7)/22;
      bubble.position.y=(6+Math.round(t*(lip+2)))/22;
    });
    for(const material of materials)material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
