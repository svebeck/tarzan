import {pixelRig} from './forest-enemies.ts';
import {palette} from './pixel-palette.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

// Drawn at 22 px/tile. Keep the spines rigid while the feet or fins move.
const carapace=[
  '.........kk',
  '.........kwk',
  '....kk...kwwk....kk',
  '....kwk..kpwwk...kwk',
  '....kpwkkkpwwk.kkkwk',
  '...kkpwwkknppkkGGkpwk',
  '..kAGgnpkqkkkkAGGkgpk',
  '.kALAGGqkALwLAGGGqkkk',
  '.kLAGGqkALAAAGGqywwygk',
  'kAAGGqkAGGGGqqygBkkkkgk',
  'kGqqqqkGGqqqygBkdmkygkk',
  'kgyyyqkqgyygBkkdmkyWgkmk',
  'kBkkBgygBBkkvkkdmmkgkdmk',
  '.kkvkkkkkkvkk.kkddmmdkk',
  '...kkkkkkkkkk...kkkkk'
];
const feet=[
  ['...kBsk..kBsk...ksBk','..kBck..kck......kcBk','.kck...kBk........kck','.kk....kk.........kkk'],
  ['...ksBk..kBsk..kBsk','....kck..kck..kck','....kBk..kBk..kBk','....kkk..kkk..kkk'],
  ['...ksBk..ksBk...kBsk','....kck...kck..kck','.....kck...kBk.kBk','.....kkk...kkk.kkk']
];
const puffer=[
  '..........kk',
  '....kk...kwk....kk',
  '....kwkkkpwkkkkkwk',
  '....kpwkgppgyygwpk',
  'kk..kgnOgYYywyOngk.kk',
  'kwwkgcOgyyyyyyYgOgkwk',
  '.kpncOgYgOkgYgkkkgnk',
  '..kCOgYgOkpkOkWWhkkk',
  '..kOgYgOckpnkWhZXWkk',
  '.kcgYgOOgckgkWhZkkik',
  '.kOgYggggggggkhZZikekk',
  '.kggYgggggggggkkkkskek',
  '..kYgggYgwwwwwwwwksek',
  '..knpnnnwwkpwwwwwpkk',
  '.kpwwppwwwnpkwwwwpk',
  'kwwkpnwwwwwnpwwwnpkk',
  'kk..knnwwwwwwwnnpkwk',
  '...kpwknnnnnnnpkk.kk',
  '...kwkkkknpkkkwk',
  '...kk...kpwk..kk',
  '.........kk'
];

export function spinyWildlife(kind:'thornBeetle'|'puffer'){
  const {group,piece,materials}=pixelRig(palette);
  const finish=deathFinish(group);
  const beetle=kind==='thornBeetle';
  const shell=beetle ? piece(carapace,-12,10,.02) : piece(puffer,-10,11,.02);
  const legs=beetle ? feet.map(frame=>piece(frame,-11,-5,0)) : [];
  const tail=beetle ? null : piece(['.kkk','kppsk','ksseek','.kReek','kesssk','ksekk','.kk'], -14,4,0);
  const fin=beetle ? null : piece(['.kkk','kpssk','kseesk','.kRek','..kk'], -5,1,.04);
  return {group,update(enemy:PatrolMonster|null,time:number,_acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const fall=fallPose(enemy.collapse);
    group.position.set(enemy.x,enemy.center.y,1.1);
    group.scale.x=enemy.facing;
    group.rotation.z=enemy.facing*Math.PI*fall;
    if(tail && fin){
      const beat=Math.round(Math.sin(time*11)*(1-fall));
      tail.position.y=(4+beat)/22;
      fin.position.y=(1-beat)/22;
    }else{
      const phase=enemy.hearts ? Math.floor(enemy.stride)%4 : 1;
      shell.position.y=(phase%2 ? 9 : 10)/22;
      for(let i=0;i<legs.length;i++)legs[i].visible=i===(phase===3 ? 1 : phase);
    }
    for(const material of materials)material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
