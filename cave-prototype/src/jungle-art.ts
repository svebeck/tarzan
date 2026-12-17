import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import { MONSTER_CRUMBLE_PROGRESS, type PatrolMonster } from './patrol-monster.ts';
import type { Jungle } from './jungle.ts';
import type { JunglePlan } from './jungle-levels.ts';
import { WIDTH } from './cave.ts';

const nut=[
  '..kkkkk','.kphppck','kpppckdck','kpcpkcdck','kcccddkdk','kccdcdddk','.kdddddk','..kkkkk'
];

export function jungleEnemy(kind:'monkey'|'snake'|'piranha'|'crocodile') {
  const {group,body,materials,piece}=pixelRig();
  let animate:(walk:number,time:number,wind:number,bite:number,recover:number)=>void;
  if(kind==='monkey') {
    const tail=piece([
      '..kkkkk','.koppcck','kockkkdck','kck..kcdk','kck.kccdk','kck..kkk','kcck',
      '.kcckk....kkk','..kdcckkkkcck','...kddccccdk','....kkkkkkk'
    ],-4,9,-.08,11,8);
    const feet=[-5,3].map(x=>piece(['.kcdck','kccddk','kdddk','.kdkkk','.kppphk','.kkkkkk'],x,6,-.04,3));
    piece([
      '....kkkkkk','..kkoccccdk','.koccppppcck','kccdphhhhpcdk','kcddphhppcdck','kdddcpppcddck',
      'kpdcdcccdkdpk','kppkddddkkppk','.kkkddddkkkk','....kkkk'
    ],-7,14,0);
    const head=piece([
      '......k..kk','.....kckkockkk','....kcpopoccddk','..kkoccccocccdk',
      '.kcccdkkkkddccdk','kcpddphpppphppck','kpdpdkddphppkdpk','kcppcpwkkppkkwpk',
      '.kccdpwwekkewwpk','..kkcdpppppppppkk','...kddpppdkdkpppk','..kcdcppkkkkkkkpk',
      '...kcdpkwhrrhwwpk','....kcdprRRRrrpk','.....kkpppppppk','.......kkkkkkk'
    ],1,16,.035,8,9);
    const arm=piece([
      '.kkkk','koccck','kccddk','kccddk','kccdk','kcpdk','kpppk','khppk','.kkk'
    ],-4,12,.06,2,2);
    const coconut=piece(nut,0,-7,.01,4,4);
    arm.add(coconut);
    animate=(walk,time,wind,bite,recover)=>{
      const raise=wind*(1-bite);
      head.rotation.z=-.12+.05*Math.sin(time*6)-bite*.17;
      arm.position.x=(-4+9*bite*recover)/22;
      arm.rotation.z=-.38-2.27*raise-3.85*bite*recover;
      coconut.visible=wind>.06 && bite<.88;
      tail.rotation.z=.15*Math.sin(time*5);
      feet[0].rotation.z=walk*.38;feet[1].rotation.z=-walk*.38;
      body.position.y=.045*Math.abs(walk)-.07*raise+.1*bite*recover;
    };
  } else if(kind==='snake') {
    const coil=piece([
      '..........kkkkkkkk','........kkYLLFFBBGkk','..kk..kkLFGBBGLFFFBGk',
      'kkLFkkFBGGkGGGBBBFBGk','kGFFLLFkkkkLLFLLBBGk','.kkGBBBFFLLFBBGGGGk','...kkkkkkkkkkkkkkk'
    ],0,0,0,14,7);
    const neck=piece([
      '..kkkkkk','.kLLLFFBk','kLFFBGoock','kFGBGkyyok','kBGFGkoyok','kGFFBkoyok',
      '.kLLFBGyok','..kYLLByok','...kLFFBGk','....kFFBGk','...kFFBGk','..kLFBGk','.kLFBGk','kLFBGk'
    ],0,3,.02,3,14);
    const head=piece([
      '....kkkkkk','..kkYLLLFFkk','.kLLFFLFFFBGkk','kLFBGGkkkkFFFBk','kFBGFFGkoyeGGBGk',
      '.kGBFBGGkkkLLGkk','..kGBBFFFFLLLFFk','...kkGGkkkkkkkk','.....kdrRkhk.whk','.....kdrRkk..kk',
      '......krrkkk','.......kyyyok','........kkkk'
    ],3,12,.04,5,7);
    neck.add(head);
    const tongue=piece(['........R','rRRRRRRR','........R'],9,-2,-.01);
    head.add(tongue);
    animate=(walk,time,wind,bite,recover)=>{
      const lunge=bite*recover;
      coil.scale.x=1+.1*walk;
      neck.rotation.z=.12*Math.sin(time*5)+wind*.38*recover-1.42*lunge;
      head.rotation.z=-neck.rotation.z-.15+.25*lunge;
      tongue.visible=Math.sin(time*11)>.18 || wind>0 && bite<1;
    };
  } else if(kind==='piranha') {
    const fin=piece(['kk','kRkk','korkkk','kRorrrk','krRrkk','kRrk','krk','kk'],-6,6,-.01,6,4);
    piece([
      '....kkk..k','....kRrkkRkk','...kkrrrrrrkkk','..kijjhhhjiiitk','.kiijtaiitkkktak',
      'kiataiiatkoywktkk','ktaattttaGkkkakk','kttvvtattttkkkkk','.krrRRorrrkwkwk','..krRooyork.k.k',
      '...kkRRrrrkkkk','....krkkkk','....kk'
    ],-9,14,0);
    const jaw=piece(['.kk.k.kk','krwhwhhk','kRooork','.kkkkk'],1,5,.02);
    animate=(walk,time,wind,bite,recover)=>{
      fin.scale.x=.8+.24*Math.cos(time*18);
      body.rotation.z=.09*walk+.26*wind*recover;
      jaw.rotation.z=-.16-.62*wind*(1-bite);
    };
  } else {
    const tail=piece([
      '.................kk..kkk','.............kk.kLLkkYLFk','.........kkkkLFkLFFFLFFBk',
      '.....kkkkYLLFLFLFBGFFBFGk','kkkkkLLLFFBFFBGGBBBGBBGGk','kGFFFFFFBGGBGGGGBBBGGBBGk',
      '.kkGGGBBGGBBGBBBGGGGGGGGk','...kkkkGGGGGGGGGGGGBFFLFk','.......kkkkkGGGGGBFFLLFFk','............kkkkkLLLLFBGk'
    ],-11,9,-.04,24,5);
    piece([
      '.....kk...kkk....kk....kkk.....kk',
      '....kFLk.kYFLk..kYLk..kYLLk...kLFk',
      '..kkLFFLkLFFFLkkLFFLkkLFFFLkkkLFFLkk',
      '.kLLFFFLFFBBFLFFFBGLFFFBGFLFFBBFLFFLkk',
      'kLFBBGFFBGFFBGFFBGGFBGGFFBBGBBGBBBFBBGk',
      'kGFFBFFBBGBBBGBBGFBBGBGBBFBBBGBGBBGBBBk',
      'kBGBBGBGGBGBBBGGGBGBGGGBBGBGGGBBGGGGBk',
      'kGGGBGGBBBGGGBBBGGBBGGGGBGGGBBGGGBBk',
      '.kBGGGGGBGGGGGGGGGGGGGGGGGGBGGGGBBk',
      '..kkBBBGGBBBBBGGBBBBBBGGBBBBBGGGBk',
      '....kkFLLFFLLLFFLLFFLLLFLLLFFLLFk',
      '......kkYLLYLLYLLYLLYLLYLLYLLLkk',
      '........kkkkkkkkkkkkkkkkkkkkkk'
    ],-19,18,0);
    const head=piece([
      '..kkk....kkkk','..kLFkkkkYLLFk','kkLFFLLFFFBGBkkk','kFLFFBGGkkkkkFFGk........kkk',
      'kLBBFGGBkoyykBFFBkkkkkkkkLFFk','kFGBGBBBGkrkGFFLFFYLLYLLFBkGk',
      'kBGBGFFBFFLFFLFFFFLFLFFLFFFBk','kGGGBBBBFFBBBBBBBGBGGBGBGBBk',
      '.kkGGGkkkkkkkkkkkkkkkkkkkkk','...krrkwhkkhkwhkwhkkhhkwwk','...kdrk.k..k..k..k..kk.kh','....kk..................k'
    ],12,13,.04,3,6);
    const jaw=piece([
      '.....kk..k..k...k...k...k','....kwhkkhkkhkkkhkkkhkkwhk','..kkRrrrrrrrrrrrrrRRRrrrk',
      '.kGFLYLLYLLYLLYLLYLLYLLk','kBGGBFFLFFLFFLFFLFFLFFk','.kkkkkkkkkkkkkkkkkkkkk'
    ],11,9,.03,2,2);
    animate=(walk,time,wind,bite,recover)=>{
      tail.rotation.z=.09*walk;
      head.rotation.z=.035+.66*wind*(1-bite)-.1*bite*recover;
      jaw.rotation.z=-.045-.22*wind*(1-bite);
    };
  }
  const grey=new T.Color(0x44404c);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    const hit=enemy.rules.windup;
    const wind=T.MathUtils.smoothstep(t,0,hit-.1),bite=T.MathUtils.smoothstep(t,hit-.1,hit+.01);
    const recover=1-T.MathUtils.smoothstep(t,hit+.08,hit+.37);
    const size=1-T.MathUtils.smoothstep(enemy.defeat,MONSTER_CRUMBLE_PROGRESS,1);
    group.position.set(enemy.x,enemy.y+enemy.collapse*.16,1.04);
    group.scale.set(enemy.facing*size,size,1);
    group.rotation.z=enemy.facing*(enemy.stagger*.43+enemy.collapse*1.52);
    animate(Math.sin(enemy.stride*.48),time,wind,bite,recover);
    for(const mat of materials) mat.color.setHex(0xffffff).lerp(grey,enemy.collapse).multiplyScalar(1+enemy.hitFlash*5);
  }};
}

// Gold bindings distinguish usable swings from the curtains of tangled roots.
function hangingVine(height:number) {
  const rows=Array.from({length:height},(_,y)=>{
    const rope=['kYLFBk','kLYLFk','kFLYLk','kBFLYk','kFBFLk','kLFBFk'][y%6];
    const leaf=['kkkk','kYLLkk','kLLFFFkk','kLFFBBBGk','kLFBGGkk','kFBGkk','kGkk'][y%29] ?? '';
    const tie=y>height-28 && y<height-5 && y%9<5;
    const strand=tie ? ['kddddk','kyyyok','kophok','koccok','kddddk'][y%9] : rope;
    return (y%58<29 ? leaf.split('').reverse().join('') : '').padStart(9,'.')+strand+(y%58>=29 ? leaf : '');
  });
  rows.push('........kkGGGGkk','.......kLLFBBFFLk','......kYLFBGGFBFLk','.....kLFBGk..kGBFLk','.....kFGkk....kkBGk','.....kk.........kk');
  return rows;
}

export function jungleArt(junglePlan:JunglePlan) {
  const {group,piece}=pixelRig();
  const vines=junglePlan.vines.map(vine=>piece(hangingVine(Math.round(vine.length*22)),vine.x*22,vine.y*22,.83,12));
  const roots=[
    '..kkFLFk.BGkk.LFkk.LFGk','..kYFFkkkGLLBkLFk.kFLFk','..kLFkkkFLFBBGFLkkkFFBk',
    '.kFBBGGFLFBkGGFFLBkFLGk','kFLLLBBFFGkkBBFGFLFFBGk','kYLLFGBFGkLFBFFkGFLLFk',
    'kLLFBGBFkLYFBGFBkBBFFk','kLFGkBBkkLFBGkBLFkBGkk','kFGk.BLkLFBGBkGLFBkGLk',
    'kGk.kLFkFBGGGFBkFLBkFLk','kk.kYLFGGFLFBGLBGFBkFLk','..kYLFBBFLYLLBGFBGGkBGk',
    '.kYLFBGFLFLFFLBBFFBGGk','kLLFBkFLFBFBBFLBLFkGLkk','kFBBkLFFGFBBGGFLYFkBLFk',
    'kGGkLLFBFBGGFBkFLFBkFLFk','kk.kLFBGFGkFFFGkLFBkBFLk','..kFLBGFFkLLFLBkFFGkGFBk',
    '..kLFkBFGkLFBGFLkBGkBGk','..kFLkBGkFLBGkLLBkGkFGk','..kFFGFGkFBGkkFLFkBLFk',
    '..kFLFkkBGGkk.LFBkLFFk'
  ];
  const spikes=[
    '...........k','..........kwk','..........kwk.....kk','..kk.....kwhk....kwk',
    '..kwk....kwyrk..kwhk','..khwk...kyerk.kwyok','..kyyok.khyerk.kyeRk',
    '...koeRkkyyeRkkyeRk','...kyeerkoeRRkoeerk','kk.kkeRrkoeRrkeRrk..kk',
    'khwkkRRrkeRRrkerkkkwhk','kyoekRrkrRrrkrkrkyeRk',
    '.koRrkGBkrrkBGrkeRrk','..krkFLBGkkGLFFkrkk',
    '.kGFLBkGFLFBkGBFFBGk','kGBkGBBGkBBGGkBGkGBBk','kkkkkkkkkkkkkkkkkkkkkk'
  ];
  const anchored:{mesh:T.Mesh;cell:number}[]=[];
  // Continue the vine into the canopy. Only the length below the knot swings.
  const canopy=Array.from({length:400},(_,i)=>['kBFGk','kFLBk','kLFBk','kBFFk','kGBFk'][i%5]);
  const knot=[
    '....kkkk..kLLFk..kkk','..kkLYLLkkkLFFkkkLLFkk','kLLFFFLFFLLFFLFLFLFFBGk',
    'kFFBGGGFLYLLLFFBGBBBGGk','kGBGkkFLFFBBBFLFFGkkGGk','kkk..kFFGkooydkBFGk..kk',
    '.....kFGkkpyydkkBGk','.....kk.kpocook..kk','........koyyydk','.........kkkkk'
  ];
  for(const {x,y} of junglePlan.vines) {
    piece(canopy,x*22,y*22,.75,2,canopy.length);
    piece(knot,x*22,y*22,.88,11,5);
  }
  for(const perch of junglePlan.patrols) {
    if(perch.kind!=='monkey') continue;
    for(const side of [-1,1]) {
      const x=perch.x+side*1.5;
      const cell=Math.floor(x)+(perch.y-1)*WIDTH;
      anchored.push({mesh:piece(canopy,x*22,perch.y*22,.46,2,canopy.length),cell});
      anchored.push({mesh:piece(knot,x*22,perch.y*22,.76,11,2),cell});
    }
  }
  for(const {x,bottom,top} of junglePlan.walls) {
    // The upper curtain still hangs from the canopy after the lower roots are cut.
    for(const offset of top-bottom>5 ? [-.24,.05,.31] : []) {
      const strand=piece(canopy,(x+.5+offset)*22,top*22,.49,2,canopy.length);
      strand.rotation.z=offset*.32;
    }
    for(let y=bottom;y<top;y++) {
      const mesh=piece(roots,(x+.5)*22,(y+1)*22,.76,12);
      if(y%2) mesh.scale.x=-1;
      anchored.push({mesh,cell:x+y*WIDTH});
      if(y===top-1 || y%3===0) {
        const tuft=piece(knot,(x+.5+(y===top-1 ? 0 : y%2 ? -.43 : .43))*22,(y+1)*22,.79,11,4);
        tuft.scale.setScalar(y===top-1 ? 1.6 : 1);
        tuft.rotation.z=y===top-1 ? 0 : y%2 ? .53 : -.53;
        anchored.push({mesh:tuft,cell:x+y*WIDTH});
      }
    }
  }
  const bushes=junglePlan.thorns.map(plant=>{
    const mesh=piece(spikes,(plant.x+.5)*22,plant.y*22,.82,11,spikes.length);
    if(plant.x%2) mesh.scale.x=-1;
    return {plant,mesh};
  });
  const nuts:T.Mesh[]=[];
  return {group,update(state:Jungle,solid:Uint8Array,x:number,y:number,time:number){
    for(const {mesh,cell} of anchored) mesh.visible=!!solid[cell];
    for(const {mesh,plant} of bushes) {
      mesh.visible=state.hasThorn(plant,solid);
      // Pulse the warm edges together along a patch, keeping the roots dark.
      const heat=.5+.5*Math.sin(time*4-plant.x*.55);
      mesh.material.color.setRGB(1+.85*heat,1+.28*heat,1);
    }
    vines.forEach((mesh,i)=>{
      const vine=state.plan.vines[i];
      const angle=state.held===vine ? Math.atan2(x-vine.x,vine.y-y) : .029*Math.sin(time*1.7+i);
      mesh.rotation.z=state.held===vine ? angle : T.MathUtils.lerp(mesh.rotation.z,angle,.15);
    });
    while(nuts.length<state.coconuts.length) nuts.push(piece(nut,0,0,1.31,4,4));
    nuts.forEach((mesh,i)=>{
      const shot=state.coconuts[i];
      mesh.visible=!!shot;
      if(!shot) return;
      mesh.position.set(shot.x,shot.y,1.31);
      mesh.rotation.z=shot.age*10;
    });
  }};
}
