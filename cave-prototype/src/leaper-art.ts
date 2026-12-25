import {MathUtils} from 'three';
import {pixelRig} from './forest-enemies.ts';
import {deathFinish,topple} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const chitin={
  k:'#100f24',s:'#20213d',b:'#1c4855',m:'#16837c',l:'#56d794',h:'#bcf48a',
  r:'#a44533',o:'#ff9d27',y:'#ffed60',w:'#fffaca',p:'#cb7b47'
};
const basalt={
  k:'#100921',s:'#26122f',b:'#522044',m:'#903050',l:'#ca4144',h:'#ff9855',
  r:'#dd2523',o:'#ff6e1d',y:'#ffd738',w:'#fff4bb',p:'#c28170'
};

export function leaperModel(kind:'caveHopper'|'vaultFiend'){
  const heavy=kind==='vaultFiend';
  const {group,body,materials,piece}=pixelRig(heavy ? basalt:chitin);
  // Feet tuck up behind the shell. The fiend pulls both fists up
  // before striking the ground, the insect unfolds its rear legs.
  const feet=[-1,1].map(side=>piece(heavy ? [
    '..kkkkk','.kmlmmbk','kmlmbbsk','kmbbbssk','.kbsssk','..kbbsk',
    '..kmsbkkk','.kmbspwphk','.kkkkkkkkk'
  ] : [
    '..kkk','.klhmk','klmmmk','kmbbsk','.kbbk','..ksk','...kbkkk','....kpppk','.....kkkk'
  ],side*(heavy ? 5:3),heavy ? 9:8,side*.02,4));
  piece(heavy ? [
    '..kk...............kk',
    '..khk.............khk',
    '..kphkkk.......kkkhpk',
    '.kkbmllmkkkkkkkmlmbkk',
    'kmlmmbbmbmlllmbmbbbbmk',
    'klhmlmbbskbbbksbbmlmlk',
    'kmlbbskkkrbbbrkkksbbmk',
    'kbsskkkbsorkrosbkkkssbk',
    '.kkk.kmbbroyorbbmk.kkk',
    '.....ksbbbryrbbbsk',
    '......kmbroyorbbk',
    '......kbsorbrosbk',
    '......kssbbsbbssk',
    '.......kmbbmbbsk',
    '.......ksbbbbbsk',
    '........kkkkkkk'
  ] : [
    '....kkkkkk',
    '..kklwhllmkk',
    '.klwlhllmlmbk',
    'klhlmlmmllbmk',
    'klmmllbmmmbbbk',
    'kmmllbbmbbbsk',
    'kbmmsssbsskkk',
    '.kbbsskkpppk',
    '..kkkkkkkkk'
  ],heavy ? -11:-10,heavy ? 21:13,0);
  const head=piece(heavy ? [
    '.kkkk............kkkk',
    'kwphk......kk....khpwk',
    'kwhbkk...kkorkk..kbhwk',
    'kphsbk..kmlolmlkkbshpk',
    '.kphsbkkmlyyylmbbshpk',
    '..kbppbmmlololmbppbk',
    '...kksblmmrormmlskk',
    '..kmmmmbbbrrrbbbmmmk',
    '.kblhlmlmbbbbmmlhlmbk',
    '.kbbkoywwkkbkkwwyokbk',
    '..ksbkoyyykkkyyyokbk',
    '...kmbkkkrbbbrkkkbk',
    '...kbmkpkksbskkpmmbk',
    '....kbkwkkkkkkkwkbk',
    '....kskwhrrrrohwksk',
    '.....kskhwpppwhksk',
    '......kkkbbbbkkk',
    '.........kkkk'
  ] : [
    '...........kk',
    '.........kkhk',
    '...kk...kkk',
    '...khk.kk',
    '....kk.kk',
    '...kkllmmkk',
    '..klwlllmmbk',
    '.klmmkkkhlmk',
    '.kmkhlhwhhkk',
    'kmbklhwhhlkk',
    'kbskkhlhlksk',
    'ksmbskkkk.kw',
    '.kkkppwkkwhk',
    '....kkkkkk'
  ],heavy ? 2:5,heavy ? 18:10,.04,heavy ? 11:6,heavy ? 11:10);
  const arms=[-1,1].map(side=>piece(heavy ? [
    '..kkk','..khpkk','.kkbhpbkk','kmlmmmbbk','klmbbbssk','kbbssbsk',
    '.ksrrsk','kmboyrbk','klsrrbmk','kmbbbsbk','kbssbssk','kphkhphk','.kk.kkk'
  ] : [
    'kk','klkk','.kmk','..kbk','..ksk','...kpk','...kkkk'
  ],heavy ? side*9:side*2,heavy ? 15:7,.06,heavy ? 4:1,heavy ? 2:0));
  const dust=[-1,1].map(side=>piece(heavy ?
    ['..h.....','.....o..','.p....y.','...hp..p','bbmhhppk'] :
    ['.p...','...h.','mbppk'],0,0,-.01,0,heavy ? 5:3));
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const leap=enemy.leap!;
    const t=enemy.attackTime===null?-1:enemy.attackTime+acc;
    const air=leap.airborne;
    const wind=t<enemy.rules.windup && !air ? MathUtils.smoothstep(t,0,enemy.rules.windup) : 0;
    const impact=leap.impact/.14;
    const walk=enemy.canAttack?Math.sin(enemy.stride*.56):0;
    const crouch=Math.round((heavy ? 5:3)*Math.max(wind,impact));
    group.position.set(enemy.x,enemy.y,1.08);
    group.scale.x=enemy.facing;
    group.rotation.z=enemy.facing*enemy.stagger*.65;
    body.position.y=(Math.round(Math.abs(walk))-crouch)/22;
    head.rotation.z=air ? -.13:.04*Math.sin(time*5)-.16*wind;
    feet.forEach((foot,i)=>{
      const side=i*2-1;
      foot.rotation.z=air ? (heavy ? .55*side:-1.17+.28*side):side*(walk*.46-wind*.76);
      foot.position.y=((heavy ? 9:8)+crouch*.6)/22;
      const arm=arms[i];
      arm.rotation.z=heavy ? side*(.21+wind*1.95+(air ? 1.32:0)+walk*.19):.3+side*.4+(air ? .84:0);
      arm.position.y=((heavy ? 15:7)+crouch*.45-3*impact)/22;
      const puff=dust[i];
      puff.visible=impact>0;
      puff.scale.set(side*impact,impact,1);
      puff.position.set(side*((heavy ? 1.44:.72)-.68*impact),crouch/22+.12*(1-impact),-.01);
    });
    for(const material of materials)material.color.setScalar(1+wind*.48+enemy.hitFlash*5);
    topple(group,enemy,heavy ? .56:.35,heavy ? .43:.27);
    finish.enemy(enemy);
  }};
}
