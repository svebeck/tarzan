import {MathUtils} from 'three';
import {pixelRig} from './forest-enemies.ts';
import {deathFinish,topple} from './death-art.ts';
import {palette} from './pixel-palette.ts';
import {SNOW_DEPTH} from './generator.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const ease=MathUtils.smoothstep;

export function iceGnome() {
  const {group,body,piece,materials}=pixelRig(palette);
  const coat=piece([
    '....kkkkkk',
    '..kkaalllaakk',
    '.kllllaTTTaaak',
    'kllkkTaaaaTTaak',
    'klk.kXlaaaTTTTk',
    '.k..kTlllaaaTTk',
    '....kalllaaTTTkk',
    '...kaalllaTaaTTTk',
    '..kTTTTTTTTTTTTTk',
    '..khWWWhWWWWWWWhk',
    '.khWhhhhhhhhhhhhk',
    '.kthiNkksssskksk',
    '.kthiNhykkppkhyk',
    '.kthihNkpsnnppsk',
    '..kihWWkpspppskWk',
    '..kiiWhWWkskkWhk',
    '..kTiWhWWWWWhWhk',
    '..kaliWhWWWhhhk',
    '..kalaThhWhhiTk',
    '..kTTTTihhWhTTk',
    '..kNNNggkhhNNNk',
    '..kTaagggkTaaTk',
    '.kallaaTTTTTaTNk',
    '.kNNNNNNNNNNNNNk',
    '..kbbbk..kbbbbk',
    '.kkkkkk..kkkkkk'
  ],-8,26,0);
  const arm=piece(['..kkk','.klXNk','khhaTk','kWhaTk','.kTTk','.kRRk','.kerek','..kkk'],-4,10,.06,2,1);
  const ball=piece(['..hhh.','.hWWWh','hWWWWl','hWWWll','.hllX.','..XX..'],0,0,.01,3,3);
  arm.add(ball);
  ball.position.set(0,-9/22,.01);
  const mound=piece(['.......hhhhhh','...hhhhWWWWWWhhh','.hhWWWWWWWWWWWWWWhh','hhlhhhhhhhhhhhhhhhhlh','..XXiiXXlllllllXXii'],-10,4,.09);
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,_time:number,_acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const t=enemy.attackTime ?? -1,release=enemy.rules.windup;
    const rise=enemy.inSnow && enemy.hearts ? ease(t,0,.32)*(1-ease(t,1.94,2.25)) : 1;
    group.position.set(enemy.x,enemy.y,1.09);
    group.scale.x=enemy.facing;
    body.position.y=enemy.inSnow ? SNOW_DEPTH : 0;
    mound.visible=enemy.inSnow && !!enemy.hearts;
    // Reveal successive rows from the tip of the hat, keeping the snow line fixed.
    coat.visible=rise>0;
    coat.position.y=26*rise/22;
    coat.scale.y=coat.material.map!.repeat.y=rise;
    coat.material.map!.offset.y=1-rise;
    arm.visible=rise>.95;
    ball.visible=t>.32 && t<release;
    arm.rotation.z=-2.83*ease(t,.3,1.1)+4.22*ease(t,release-.14,release+.07)-1.39*ease(t,1.65,1.94);
    topple(group,enemy,.54,.23);
    for(const material of materials) material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}

export function snowRam() {
  const {group,body,piece,materials}=pixelRig(palette);
  const fleece=piece([
    '......kkkk...kkkkk..kkkk','....kkWWWWkkkWWWWWkkWWWWkk',
    '..kkWWWWWWWWWWWWWWWWWWWWWWk','.kWWWWWhWWWWWhWWWWWWWWWhWWhk',
    'khWWWWWhhWWhhhWWWhWWWWWhWWhhk','khWWhhhihhhihhWWhhWWhhhiWWhik',
    'khWhihhhhhhhhhhhihhhihhhhWhik','kihhhhhhWWhhhhhhhhhhWWhhhhik',
    '.kihhhhhhhhihhhhhhhhhhhhhik','.kiihhihhhiiihhihhhihhhhiik',
    '.kNiiiiiiiiiiiiihhiiihhiik','..kNNiiNNiiiiiiiiiiiiiiNk',
    '...kkNNNkNNiiNNiiNNNiNNk','.....kkk.kkkkkkkkk..kkk'
  ],-17,21,0);
  const legs=[-12,7,-10,4].map((x,i)=>piece([
    '.kkkk','khhik','khhik','kiik','kNik','.kNk','.kNk','.kNNk','.kmmk','kkkkk'
  ],x,10,i<2 ? .015 : -.01,2,0));
  const horns=piece([
    '.....kkkkkkk.....kkk',
    '...kkpwwppggkk..kpgBk',
    '..kpwpgBgpgggBkkpBgck',
    '.kwpgBBbBBBggpBkBgkk',
    '.kpgBbkkkkkBBgpkhkk',
    'kpgBbkcppgBkbBgkhWk',
    'kpgbkcgwpgBkbBgkhWWk',
    'kgBbkpgkbBbkbBgkhWhhk',
    'kgBbkpgkbbkkBgkhihhhk',
    '.kgBkbBkkkkbgBkiNNNNk',
    '.kBgBBbbbbBggkhNkyyrk',
    '..kBgcgggggBkhihNkkNk',
    '...kkBBBBBkhhhiNNNNNNk',
    '.....kkkkkhiihiNNNNNNNk',
    '........khhiihNNkkmmmk',
    '........khhhiiNkNkkkNk',
    '.........khhiNNNkkkkk',
    '.........khhiiNk',
    '..........kk.k'
  ],6,16,.05,6,12);
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,_time:number,_acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const attack=enemy.attackTime,t=attack ?? -1,windup=enemy.rules.windup;
    const rushing=t>=windup && t<windup+enemy.rush;
    const brace=ease(t,0,windup*.68)*(1-ease(t,windup+enemy.rush,windup+enemy.rush+.4));
    const paw=t>0 && t<windup ? Math.sin(t*23) : 0;
    const gait=attack===null ? Math.sin(enemy.stride*.66) : rushing ? Math.sin(t*35) : 0;
    group.position.set(enemy.x,enemy.y,1.09);
    group.scale.x=enemy.facing;
    body.position.set(rushing ? 0 : -.12*brace,enemy.inSnow ? SNOW_DEPTH : 0,0);
    fleece.rotation.z=-.09*brace;
    fleece.position.y=(21-1.6*brace+Math.abs(gait))/22;
    horns.position.y=(16-6*brace+.8*Math.abs(gait))/22;
    horns.rotation.z=-.47*brace;
    for(const [i,leg] of legs.entries()) {
      leg.rotation.z=(i===1 ? paw*.58 : 0)+(i===0 || i===3 ? 1 : -1)*gait*(rushing ? .84 : .41);
      leg.position.y=(10+(i===1 ? Math.max(0,paw)*2 : 0))/22;
    }
    topple(group,enemy,.60,.34);
    for(const material of materials) material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
