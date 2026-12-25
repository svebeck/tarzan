import {pixelRig} from './forest-enemies.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const granite={
  k:'#100f21',s:'#242039',b:'#403d5c',m:'#696685',l:'#a0a4ba',w:'#e2dfd6',
  r:'#b42037',o:'#ff6225',y:'#ffed86'
};

export function gargoyleModel(){
  const {group,body,materials,piece}=pixelRig(granite);
  const folded=piece([
    '.......kk','.....kkwk','....klmk','...klmbk','..klmsbkk',
    '..kmbsblmk','.klmbskmmk','.klbmskbmmk','.kmbmsksbmk',
    'klmbmbsksbmk','klbsmmsksbmk','kmbsbmbskbbmk','kmbsbmbskbsbk',
    'kbssbmbsskssk','kssksbmbskksk','ksk.ksbbskskk','kk..kssbsk',
    '....kskskk','....kk.k'
  ],-14,32,-.04);
  const wing=piece([
    '..............kk','............kkwk','.......kkkkklmk','.....kklwwllmkk',
    '...kklmmmlmmmlkk','..klmbbblmbbbmlkk','.klbbssmmbsssbmlkk','kmbssbmlbsssssblmkk',
    'kkssbmlbssbmbssblmkk','..ksmmbssbmmmbssblmkk','..kmlbssbmmbbbbsbblmkk',
    '.klmbssbmbbssbbbsbblmk','.kmbssbmbsssssbbsksbmk','kmbssbmbsskkkssbskksbk',
    'kbssbmbssk...kkssk.kkk','kskkmbssk......kkk','kk.kbssk','...kssk','...ksk','...kk'
  ],-4,17,-.05,21,14);
  const far=piece([
    '....kk','..kkmk','.kmlbkk','kmmbbmk','kbsssbbk','ksskkssbk','kkk..ksbk','......kk'
  ],3,10,-.03,4,0);
  piece([
    '......kkkkkkkk','....kkllwwllmmkk','...klmmmlmmlmlmk','..klmbbbmbbmlmmbk',
    '.klmbssbbmmkbbmlk','.kmbsssbmlmmbbmbk','klmbsssbblmmlbmbk','kmbsssssbbmmmbbk',
    'kbbsskkssbblmbbk','ksbskmmksbbmbbk','.kkkbbbmkssbsk','...kssssbkkkk','....kkkkk'
  ],-9,20,0);
  const leg=piece([
    '..kkkkkk','.klwwllmk','klmmlmbbk','kmbbmbssk','kbssbmsk','.ksbbsk',
    '..kmbbkkk','..kmmmlmlk','..kbblblblk','..kskwkmkwk','...kkkkkkk'
  ],-5,11,.02,3);
  const arm=piece([
    '..kkkkk','.klwwlmk','klmmlmbk','kmbbbmsk','kbssmbk','.kbmbsk',
    '..klmbk','..kmmmk','..kbbbk','..kmbsk','..kmbbkk','..klmmlmkk',
    '..kmbmlblmk','..kskwbkwbwk','...kkkkskkk','......kk'
  ],-1,16,.04,3,1);
  const head=piece([
    'k..............kk',
    'klk.......kk..klk',
    'kmlkk...kkwkkklmk',
    '.kbmlkkkmlmlmlbbk',
    '.kbbmlmmmmmbmmbmk',
    '..ksbbmblmlbmbbk',
    'kkmmbbmbmllmlbmlkk',
    'klmmblwwlmlbmlwwlk',
    '.kmbmmmlwllllllmk',
    '..ksmbbkkbbbmbkkbk',
    '..kbmssllkkmlkllkk',
    '.kmbbkkkkbmmbbkkk',
    '.kbbmlmmblkkllkbk',
    'ksbmlmkwkkkkkkwk',
    '.ksbmmkwklllkwwk',
    '..ksbbkkksbskkk',
    '..ksbbmmlwwllmk',
    '...kkssbmmmbbk',
    '.....kkkkkkkk'
  ],3,23,.06,9,10);
  const eyes=piece([
    'llk....kl',
    'wwwk..kww',
    '.wy....yw'
  ],1,24,.08);
  const finish=deathFinish(group);
  return {group,update(m:PatrolMonster|null){
    group.visible=!!m?.visible;
    if(!m?.visible || !m.gargoyle)return;
    const spread=m.gargoyle.unfold;
    const flap=Math.sin(m.stride);
    const fall=fallPose(m.collapse);
    group.position.set(m.x,m.y,1.08);
    group.scale.x=m.facing;
    body.rotation.z=-1.38*fall;
    body.position.y=fall*.32;
    folded.visible=spread<.36;
    wing.visible=!folded.visible;
    wing.rotation.z=1.08*(1-spread)+spread*(.12+.66*flap);
    head.position.y=(23+Math.round(spread*2))/22;
    eyes.position.y=head.position.y+1/22;
    eyes.visible=spread>.04 && !!m.hearts;
    leg.rotation.z=-.93*spread;
    far.rotation.z=.58*spread;
    arm.rotation.z=1.05*spread;
    for(const material of materials)material.color.setScalar(1+m.hitFlash*4);
    finish.enemy(m);
  }};
}
