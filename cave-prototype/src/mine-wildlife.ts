import {pixelRig} from './forest-enemies.ts';
import {palette} from './pixel-palette.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

// Drawn facing right. Each pose has a common ground line, including the
// trailing arms of the little eye and the snail's undulating foot.
const eyes=[
  '.......kkkkkk',
  '.....kkQLLLllkk',
  '....kLlTTTTTllak',
  '...kLlTTakkkaaTTk',
  '..kLlTakkywwykkTTk',
  '..klTTkgywwwyygkak',
  '.klTTkgywwWkwwygkk',
  '.kaTakgywwkkwwygkk',
  '.kTTakgywwkkwwygkk',
  'kTTTakgywwkkwwygkk',
  'kTtakkkgywkkwygkkk',
  'kttTakkbgGyyyygkak',
  '.kttTakkbbgggbkTak',
  '..kTtalTkkkkkTaTak',
  '..kTtTkaTTtaTklTTk',
];
const feelers=[
  ['.kalTkkaTkkTtakTlak','kalTk.klTkkklTk.Tlak','klTk.kalk..kalk..klak','kTk.kalk...kTTk...kTak','kttkkTk...kTtk.....kkk','.kk.kk....kkk'],
  ['..klTkklTkkTlakalTk','..klakkTak.klakklTk','...klakTak.klTk.klak','..kTak.klTk.Tak.kTak','..kkk..kTTk.kTak.kkk','.......kkk...kkk'],
  ['..klTkkaTkkTlakTlak','..kTak.klTk.Tlak.klak','..klak..klTk.kTak.kTak','...klak..kTak.kkk..kTk','....kTak..kkk.....kTk','.....kkk..........kk']
];
const skull=[
  '......kkkkkkkk',
  '....kkwwwwwwhhkk',
  '...kwwwwhhhMhhMmk',
  '..kwhhMhwwhMhhMMmk',
  '.kwhMhhMhhMMhhMmmk',
  '.kwhhhMhhMhhhhMmmk',
  'kwhhhMhhhhhMhhhMmmk',
  'kwhhhkkkkMhhMkkkkmk',
  'khMhkddddkMhkdddkmk',
  'khMhkdkQdkMhkQkdkmk....kk',
  'kMhhMkkkkMhMMkkkMk..kkkQk',
  '.kmMMhhhMkkkMhhMk..kQknk',
  '..kmmMhhMkkkMhhk..kQnkk',
  '..kUkmMwhhhhwhMk.kQnkk',
  '.kQnkkwhMwhMwhk.kQnQnk',
  'kQnnUkkkkkkkkkkkQnkyyUk',
  'knUnnnnnnnnnnnnnUnkggUk',
  'kUuUUUUUUUUnnUUUuUkkkk',
];
const wick=[
  '..........k......k',
  '.........kLk....kLk',
  '........kLwk...kLwk',
  '........klWLk.kLWlk',
  '......kkkalkkkkalkk',
  '.....kajjLLjjjjLjjak',
  '....kajjFFFjFFFFFjak',
  '...kGjFkkkFFFkkkkFGk',
  '..kGjFkwygkGkwyygkFk',
  '..kGFFkygkkGkyggkkjk',
  '.kGFGGkkkkkGkkkkkGak',
  'kGjFGGGkkkkkkkkkGGk',
  'kjFFGakkwkwwkwkkak',
  'kFFGaaGkkkkkkkkGak',
  '.kGGkGaaalllaaaGk',
  '..kk.kkkkkkkkkkk'
];
const frogFeet=[
  ['.kjFFGkk....kFak','kGFGGk......kjak','kFGk.......kjFGk','kjjGGkkk...kFjjGGkk','kkkkkkkk...kkkkkkkk'],
  ['..kGFGk.....kFGk','.kGFGk......kjak','kjGkk........kjak','kFk...........kFGk','kk.............kkk']
];

export function mineWildlife(kind:'eyeSpawn'|'graveSnail'|'wispToad'){
  const {group,piece,materials}=pixelRig({...palette,F:'#468048'}),finish=deathFinish(group);
  const snail=kind==='graveSnail',toad=kind==='wispToad';
  const body=piece(snail?skull:toad?wick:eyes,snail?-13:-10,snail?12:11,.02);
  const feet=(snail ? [
    ['.knnnnnnnnnnnnnnnnnnkk','kUUUuuUUUUUUuuuUUUUUUUk','kkkkkkkkkkkkkkkkkkkkkkk'],
    ['..knnnnnnnnnnnnnnnnnkk','.kUUUUUUuuuuUUUUUuuUUk','.kkkkkkkkkkkkkkkkkkkkk']
  ] : toad ? frogFeet : feelers).map(f=>piece(f,snail?-13:-10,snail?-6:toad?-4:-3,0));
  const eyelid=kind==='eyeSpawn' ? piece(['kTTTTTTTTTTk','kTaaaaaaaTTk','kTTTTTTTTTTk','kkkkkkkkkkkk','kttttttttttk','kTTTTTTTTTTk','kTTTTTTTTTTk','kttttttttttk'],-3,6,.04) : null;
  return {group,update(enemy:PatrolMonster|null,time:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    group.position.set(enemy.x,enemy.center.y,1.1);
    group.scale.x=enemy.facing;
    group.rotation.z=enemy.facing*Math.PI*fallPose(enemy.collapse);
    const phase=Math.floor(enemy.stride*.68)%4;
    const pose=toad ? Number(enemy.hop?.airborne) : snail ? phase%2 : phase===3 ? 1 : phase;
    feet.forEach((f,i)=>f.visible=i===pose);
    body.position.y=(toad ? pose?12:enemy.hop!.wait<.16?9:11 : snail?12:11-pose%2)/22;
    if(eyelid)eyelid.visible=(time+enemy.spawnPoint.x)%3.4<.13;
    for(const material of materials)material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
