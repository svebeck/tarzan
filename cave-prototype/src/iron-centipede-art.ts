import {Group} from 'three';
import type {PatrolMonster} from './patrol-monster.ts';
import type {BossIntro} from './boss-intro.ts';
import {pixelRig} from './forest-enemies.ts';
import {ART_PIXELS as px} from './render-scale.ts';

const metal={
  k:'#100e20',s:'#20213c',b:'#333858',m:'#50628a',i:'#819fc1',h:'#c9e6ef',
  r:'#4d2430',c:'#9e4c28',a:'#ed8939',g:'#ffd474',w:'#fffddf',
  t:'#125061',v:'#16868b',u:'#21ece1',l:'#a6ffff',f:'#f64212',y:'#ffb219'
};

// Hand-plotted in profile. The jaw, shell, legs and exposed bearing have
// separate pivots. A quarter turn keeps the same pixels on any surface.
const crown=[
  '...............kkkkkkkkkkk',
  '............kkkiihhhhhiiimkkk',
  '..........kkmhhiimmmmmmmiihhmkk',
  '........kkihimmmbbbbbbbbmmmiigck',
  '.......kimmmmbbbbsbsssbbsbbmagack',
  '......khimbbbsssssbbbbbbbbbbkcagck',
  '.....kimmbbbbssbbmmmiiiimmbbskaack',
  '....kimmssbbmmiiihhhhhhimmbbskcgck',
  '...kmmssbmiihhhiiimmmbbbbsbbbkagak',
  '..kiibmiihhiimmbbbsskkkssbbbkccack',
  '.khhhhiimmbbssskkkkrrrrkkssbkagack',
  'kimmmmbssskkkkrcccaaggacrksskcaack',
  'kbbsskkkkrffykkaaggcccackrskcgack',
  '.kkkkrffyywwykrrcgwgaccckrkccack',
  '...krfywwwyyfkrccagaccarkskagack',
  '...krfygyfffrkssrcaaarrrskcagck',
  '....krrfffrrksibskrrrrrkskcgack',
  '....skkkkkksbmhimbbsssbbskcack',
  '...kimbbssbbmmiibbbsssbskagck',
  '..khiimmiiiiimmbbsssbbbkccck',
  '..kmmmmbbbssbsskkkkssskkakk',
  '...kbbssskkkkkaaccckkkrckk',
  '....kkkkkcgacckrrcccrkkk',
  '........kccrrkkkrrrrkk',
  '.........kkkk...kkkk'
];
const antenna=[
  'kkk','kgakk','.kcckk','..kagck','...kkack','.....kackk',
  '......kkagckkk','........kkcccackk','..........kkkrcgak','.............kkcck'
];
const tusk=[
  '..........kkkkk','.......kkkgwwgck','.....kkhwwwggack','...kkhwwggaacck',
  '..khwwgaaccrkk','..kwgacckkkk','.khgack','.kwack','kggck','kgck','kck','kk'
];
const plate=[
  '.......kkkkkkkkk',
  '.....kkhiihhhhiikk',
  '...kkhimmmmmmiiihmk',
  '..kiimmmbbbbbbbmmimk',
  '.khimmbsbbbssbbbmigck',
  '.kimmbssbmbbbssbbkagk',
  'kimmssbmiimmiimbbkack',
  'kmmbbmiimmmmmmbbskgak',
  'kbbmiimmbbbssssbskgck',
  'ksbmmmbsskststsskcack',
  'ksmmsskktktktksbkagck',
  'kbbskktktktktksbkcgak',
  'kssktktktktkssbbkaack',
  '.ksktktksssbmbbkcagck',
  '.kbbsssbmmiimbskcgack',
  '..kmiiiiiimmbskkaack',
  '...kmbbbbbsskcagack',
  '....kssskkkkccccck',
  '.....kkkcagacrrkk',
  '.......kkrrrkkk',
  '.........kkk'
];
const joint=[
  '.......kkkkkkk','.....kkgggggggkk','....kgaacccccagak',
  '...kgaakktttkkcack','..kgactvuuuuuvtcak','..kactullllllutcck',
  '.kgckulwwwwwllutkak','.kactulwwwwwllutkak','.kactulwwwwlluutkck',
  '.kccktulllluuutkkck','..krckvuuuuuutkkck','..krrkktttttkkccrk',
  '...kccckkkkkcccrk','....kkraagaacrrk','......kkrrrrkk','........kkkk'
];
const leg=[
  '......kkkk','....kkagack','..kkgwgacck','.kggaaccrk',
  'kagccrrkk','kackkkk','kack','kcck','kack','.kck','.krk','..kk'
];
const spike=[
  'kkkkkk','kgagackkkk','kaacccaaagkkkk','kcaaagggggggggkkkk',
  'krccaaaaaccaaaagggk','krrrcccccccrrkkkkk','kkkkrrrkkkkkk','....kkk'
];

export function ironCentipedeModel(){
  const {group,body,materials,piece}=pixelRig(metal);
  function pivot(){
    const node=new Group();
    body.add(node);
    return node;
  }
  const head=pivot();
  const jaw=piece(tusk,-25,0,.62),chin=piece(tusk,-21,-5,.59);
  const feeler=piece(antenna,-29,22,.58);
  const second=piece(antenna,-23,25,.57);
  const flare=piece(['...ffyy','..fywwy','.fywwwf','fyyyyf.','..ff...'],-11,5,.64);
  head.add(piece(crown,-16,16,.6),jaw,chin,feeler,second,flare);
  const segments=Array.from({length:8},(_,i)=>{
    const node=pivot(),z=.52-i*.055;
    const shell=piece(plate,-11,11,z);
    const bearing=piece(joint,-10,8,z+.01);
    const foot=piece(leg,-10,-4,z+.012),rear=piece(leg,-2,-4,z-.012);
    const stud=piece(['.kkk.','kgwak','kagck','kccrk','.kkk.'],3,0,z+.02);
    node.add(shell,bearing,foot,rear,stud);
    if(i===7)node.add(piece(spike,6,5,z-.02));
    return {node,shell,bearing,foot,rear,stud};
  });
  return {group,update(m:PatrolMonster|null,time:number,_acc:number,intro?:BossIntro){
    const engine=m?.centipede;
    group.visible=!!m?.visible && !!engine;
    if(!m || !engine || !group.visible)return;
    const {head:origin,warning,phase}=engine;
    const pose=intro?.pose ?? 0;
    const tense=warning ? Math.min(1,engine.age*2.5) : pose;
    const lift=Math.round(tense*4);
    const curl=m.collapse;
    // Let the miner cross the shell to strike a vent without going behind it.
    group.position.set(origin.x,origin.y,.32);
    for(const material of materials){
      material.color.setScalar(1+4*m.hitFlash+1.4*m.blockFlash+curl*2);
      material.opacity=1-m.fade;
    }
    engine.links.forEach((p,i)=>{
      const part=i===0 ? head : segments[i-1].node;
      const x=(p.x-origin.x)*px,y=(p.y-origin.y)*px;
      const angle=i*.76;
      part.position.set(Math.round(x*(1-curl)+curl*Math.sin(angle)*19)/px,
        Math.round(y*(1-curl)+curl*(1-Math.cos(angle))*17)/px,0);
      const vertical=Math.abs(p.quarter)===1;
      const overhead=!vertical && p.y>engine.floor+3;
      part.rotation.z=vertical ? p.quarter*Math.PI/2 : 0;
      // The trailing links may still be ascending after the head turns.
      const wall=p.x<engine.home ? -1 : 1;
      part.scale.set(!vertical && p.quarter===2 ? -1 : 1,
        vertical ? p.quarter===1 ? -engine.direction : wall : overhead ? -1 : 1,1);
      if(!i)return;
      const {foot,rear,shell,stud,bearing}=segments[i-1];
      const step=Math.round(Math.sin(engine.stride*2.4+i*2.1)*3);
      foot.position.x=(-10+step)/px;
      rear.position.x=(-2-step)/px;
      foot.position.y=(-4+Math.max(0,step))/px;
      rear.position.y=(-4+Math.max(0,-step))/px;
      bearing.visible=engine.exposed(i);
      if(bearing.visible)bearing.material.color.setScalar(1.3+.38*Math.sin(time*10)+3*m.hitFlash);
      stud.visible=!bearing.visible;
      const knock=intro && Math.abs(intro.age-(.94+Math.floor((i-1)/3)*.28))<.09 ? 3 : 0;
      shell.position.y=(11+(bearing.visible ? 6 : 0)+Math.round(pose*(9-i))+knock)/px;
    });
    flare.visible=warning || pose>0;
    flare.material.color.setScalar(1+tense+Math.sin(time*18)*.5);
    const spread=phase==='rush' || phase==='drop' ? 3 : lift;
    jaw.position.set((-25-spread)/px,(1+spread)/px,.62);
    chin.position.x=(-21+spread)/px;
    feeler.position.y=(22+lift)/px;
    second.position.y=(25+lift)/px;
  }};
}
