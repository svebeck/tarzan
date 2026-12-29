import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import type { PatrolMonster } from './patrol-monster.ts';
import { deathFinish, fallPose, topple } from './death-art.ts';
import type { Jungle } from './jungle.ts';
import { HEIGHT, WIDTH } from './cave.ts';
import { gardenBeds } from './river-trial.ts';
import { ART_PIXELS } from './render-scale.ts';

export const nut=[
  '..kkkkk','.kphppck','kpppckdck','kpcpkcdck','kcccddkdk','kccdcdddk','.kdddddk','..kkkkk'
];

export function jungleEnemy(kind:'monkey'|'snake'|'piranha'|'shark'|'crocodile') {
  const {group,body,materials,piece}=pixelRig();
  let animate:(walk:number,time:number,wind:number,bite:number,recover:number,fall:number)=>void;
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
    '.....kk..kkk',
    '....kcokkoyk',
    '...kcccoooockk',
    '..kcooooppppock',
    'kkcoocccdppccck',
    'kppdkphpkkppkkpk',
    'kpcdkphpwkkpwkkk',
    'kpcdkpppkkppkkck',
    '.kddcpppphppphppk',
    '..kkcphppkkppppk',
    '...kcpkkkkkkkkkk',
    '...kcpkhhhhhhhk',
    '....kcckrrrrrkk',
    '.....kcppppppk',
    '......kkccckk',
    '........kkk'
  ],1,16,.035,8,9);
    const arm=piece([
      '.kkkk','koccck','kccddk','kccddk','kccdk','kcpdk','kpppk','khppk','.kkk'
    ],-4,12,.06,2,2);
    const coconut=piece(nut,0,-7,.01,4,4);
    coconut.name='held-coconut';
    animate=(walk,time,wind,bite,recover)=>{
      const raise=wind*(1-bite);
      // Show the nut clear of the head, arc it over the shoulder, and
      // meet the projectile origin at release. The hand follows through.
      const throwWeight=wind*recover;
      const reach=T.MathUtils.smoothstep(bite,0,.96)*recover;
      const arc=Math.sin(bite*Math.PI);
      const x=-6-6*raise+18.76*reach;
      const y=6+14*raise+17.1*reach+6*arc;
      head.rotation.z=-.12+.05*Math.sin(time*6)-reach*.17;
      arm.position.set((-4+7*reach)/22,(12+4*throwWeight)/22,.06);
      const dx=x/22-arm.position.x,dy=y/22-arm.position.y;
      arm.rotation.z=Math.atan2(dx,-dy);
      arm.scale.y=Math.hypot(dx,dy)*22/7;
      coconut.position.set(x/22,y/22,.09);
      coconut.visible=wind>.06 && bite<.96;
      tail.rotation.z=.15*Math.sin(time*5)+.46*raise-.36*reach;
      feet[0].rotation.z=walk*.38;feet[1].rotation.z=-walk*.38;
      body.position.y=.045*Math.abs(walk)-.07*raise+.1*bite*recover;
    };
  } else if(kind==='snake') {
    const coil=piece([
      '..........kkkkkkkk','........kkYLLFFBBGkk','..kk..kkLFGBBGLFFFBGk',
      'kkLFkkFBGGkGGGBBBFBGk','kGFFLLFkkkkLLFLLBBGk','.kkGBBBFFLLFBBGGGGk','...kkkkkkkkkkkkkkk'
    ],0,0,0,14,7);
    const neck=piece([
    '..kkkkkkkk',
    '.kFFLLFLFFkk',
    'kLooLFFLLFFok',
    'kFooGBBFFBGok',
    'kFooGkBGGBGok',
    'kBoGGkoyyokBk',
    'kBGGBkoyyokGk',
    '.kGBGkpyookk',
    '..kGBkoyyok',
    '...kGkoyok',
    '...kGkpyok',
    '...kGkoyok',
    '..kBGkpyok',
    '..kGGkkkk'
  ],0,3,.02,3,14);
    const head=piece([
    '....kkkkkkk',
    '..kkLYYLLFFkk',
    '.kFLLLFLFFLFkk',
    'kLFLLFFBBBFFFBk',
    'kLFFGBGkkkFLFBk',
    'kFFBGGkroykFFBBk',
    'kBBGGBkkkykBGBGk',
    '.kGFFFBGkkBBBBBk',
    '.kBFFGGGGGkkkkk',
    '..kGBkwhkkwhk',
    '...kGkhrRRkhk',
    '....kpoookkk',
    '.....kkkk'
  ],3,12,.04,5,7);
    neck.add(head);
    const tongue=piece(['........R','rRRRRRRR','........R'],9,-2,-.01);
    head.add(tongue);
    animate=(walk,time,wind,bite,recover,fall)=>{
      const lunge=bite*recover;
      coil.scale.x=1+.1*walk;
      neck.rotation.z=.12*Math.sin(time*5)+wind*.38*recover-1.42*lunge-1.35*fall;
      head.rotation.z=-neck.rotation.z-.15+.25*lunge;
      tongue.visible=!fall && (Math.sin(time*11)>.18 || wind>0 && bite<1);
    };
  } else if(kind==='shark') {
    const tail=piece([
      'kk','kikk','.kaikk','.ktaikk','..ktaakk','...ktaakk','...ktaaakk',
      '....kttaaakk','....ktttaaakk','.....kttttaaakk','.....kvtttttaakk',
      '......kvtttttaakk','......kvttttttakk','......kvtaiiiiikk',
      '.....kvtaiikkkk','....kvtaiik','...kvtaiik','..kvtaiik','..ktaiik','..kaikk','..kk'
    ],-14,9,-.04,15,12);
    // The swept dorsal fin and pale belly stay legible in both water palettes.
    piece([
      '..........kk','..........kikk','...........kaiik','...........kaaiik',
      '...........ktaaiik','...........ktaaaiik','..........kkttaaaiik',
      '.........kttttaaaaikk','.......kkvttttaaaaaikk','......kkkkkkkkkkkkkkkkk'
    ],-16,27,-.02);
    piece([
      '...............kkkkkkkkkkkkkk',
      '............kkkiiwwwwwiiiiiiikkkk',
      '.........kkkiiiiiiiiiiaaaaaaaiiiikkk',
      '.......kkiiaaaaaaiaaiaaaaaaaattaaaaiiikkk',
      '.....kkiaaaaaaaiaaiaatataataaaatttaiiikk',
      '...kkiiaaaaaiaattaaatvataataaaattkkkaaiik',
      '.kkiiaaaaaaaatttttttatvatvatvaaaatkeykkaaiikk',
      'kaaaaaaaaattatttttttttvatvatvattatakRkkaaaaiik',
      'ktttttttttttttttttttttvatvatvtttaaaakaaaaaaaaak',
      'kvttttttttttttttttttttttatvattaaiiiiiiiwwwwwiik',
      '.kvtttttttttaattttttaattaaaaiiiikkkkkkkkkkkkk',
      '..kkvaaiiiiiiiiiiaiiiiiiiiiiiiiwkwhkwwkwhkwk',
      '....kkkiiiwwwwwwwwwwwwwwwwwwwwwkkwk.kw.kw.k',
      '.......kkkiiwwwwwwwwwwwwwwwwwwwwkk',
      '..........kkkiiiiiiiiwwwwwwwwwwik',
      '.............kkkkkiiiiiiiiiiiikk',
      '..................kkkkkkkkkkkk'
    ],-20,18,0);
    const fin=piece([
      '........kkttkk','.......ktttttk','......ktttaak','.....ktttaak',
      '....kvtttak','...kvtttak','..kvttaak','.kvtaiik','kvaikk','kkk'
    ],3,8,.03,11,1);
    const mouth=piece([
      'krrrrrrrrrrrk','krrRRRRRrrrk','krrRRRRrrrk','krRRRRrrk','krrRRrrk','krrrrk','krkk'
    ],10,8,-.01);
    const jaw=piece([
      '.....k..k..k..k','....kwkkwkkwkkwk','..kkwhwwhwwhwihk',
      '.krRRrrrrrrrrrk','kwwwwwwwwwwwik','kiiiiiiiiiikk','.kkkkkkkkkk'
    ],10,6,.01,2,2);
    animate=(_walk,time,wind,bite,recover,fall)=>{
      const open=wind*(1-bite),snap=bite*recover;
      const beat=Math.sin(time*8+wind*3)*(1-fall);
      tail.rotation.z=.19*beat-.24*open+.17*snap;
      tail.scale.x=.92+.13*beat;
      fin.rotation.z=.09*beat-.36*open+.18*snap;
      body.rotation.z=.035*beat+.13*open-.09*snap;
      mouth.scale.y=.35+open;
      jaw.rotation.z=-.055-.72*open+.04*snap-.19*fall;
    };
  } else if(kind==='piranha') {
    const fin=piece(['kk','kRkk','korkkk','kRorrrk','krRrkk','kRrk','krk','kk'],-6,6,-.01,6,4);
    piece([
    '.......kkk',
    '......kRRrkk',
    '..kkkkLLLLFFkk',
    '.kFLLFFFFBFFFBk',
    'kFFFBBBGGkkkFFBk',
    'kFFBBGBBkywokBBGk',
    'kBBGBGBBkoykkGBGk',
    'kBGBryBBBkkkkkkkk',
    '.kGRoryrkwhwhwhk',
    '.krReeRRkwkwkwk',
    '..krRRorrrrrrk',
    '....kkrrRRrrk',
    '......kkkkkk'
  ],-9,14,0);
    const jaw=piece(['.kk.k.kk','krwhwhhk','kRooork','.kkkkk'],1,5,.02);
    animate=(walk,time,wind,bite,recover)=>{
      fin.scale.x=.8+.24*Math.cos(time*18);
      const flare=wind*(1-bite);
      fin.rotation.z=.14*Math.sin(time*12)+.48*flare;
      body.rotation.z=.09*walk+.31*flare-.14*bite*recover;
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
    '....kkkk...kkk.kk',
    '......kLLkkFLLkLLFk',
    '.kk.kLFFLLLFBGFFFBk',
    'kLFkLFFBGkkkBGGBBBk',
    'kFLLFFBGkoyykBGFFFBk....kkk',
    'kFFFBBBGGkkkGBBFFFLFkkkkFLFk',
    'kBBBBGFFBBBBBFFFFFBFFFLFFFBGk',
    'kGGBBGBBGBGGGBGGBBGBBBBBBBBGk',
    '.kGGGGGGGGGkkkkkkkkkkkkkkkkk',
    '..kkkkkkkkkwhkwwkwhkwhkkwwk',
    '...........khk.k.khk.kh.kh',
    '............k.....k...k..k'
  ],12,13,.04,3,6);
    const jaw=piece([
      '.....kk..k..k...k...k...k','....kwhkkhkkhkkkhkkkhkkwhk','..kkRrrrrrrrrrrrrrRRRrrrk',
      '.kGFLYLLYLLYLLYLLYLLYLLk','kBGGBFFLFFLFFLFFLFFLFFk','.kkkkkkkkkkkkkkkkkkkkk'
    ],11,9,.03,2,2);
    animate=(walk,time,wind,bite,recover,fall)=>{
      const coil=wind*(1-bite);
      tail.rotation.z=.09*walk+.13*fall-.16*coil+.12*bite*recover;
      jaw.position.x=(11+3*bite*recover)/22;
      head.position.x=(12+3*bite*recover)/22;
      head.rotation.z=.035+.66*wind*(1-bite)-.1*bite*recover-.23*fall;
      jaw.rotation.z=-.045-.22*wind*(1-bite);
    };
  }
  const finish=deathFinish(group);
  return {group,walk(time:number){
    animate(Math.sin(time*20),time,0,0,1,0);
  },update(enemy:PatrolMonster|null,time:number,acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    const hit=enemy.rules.windup;
    // Show the coconut immediately when aim locks, then hold it high before the toss.
    const wind=kind==='monkey' && t>=0 ? .24+.76*T.MathUtils.smoothstep(t,0,.24) : T.MathUtils.smoothstep(t,0,hit-.1);
    const bite=T.MathUtils.smoothstep(t,hit-.1,hit+.01);
    const recover=1-T.MathUtils.smoothstep(t,hit+.08,hit+.37);
    const fall=fallPose(enemy.collapse);
    group.position.set(enemy.x,enemy.y,1.04);
    group.scale.set(enemy.facing,1,1);
    group.rotation.z=enemy.facing*enemy.stagger*.43;
    if(!enemy.hearts && kind==='monkey') topple(group,enemy,.5,.32);
    if(enemy.fish && fall) {
      const angle=Math.PI*fall;
      const pivot=enemy.rules.centerY;
      group.rotation.z=enemy.facing*angle;
      group.position.x+=pivot*enemy.facing*Math.sin(angle);
      group.position.y+=pivot*(1-Math.cos(angle));
    }
    animate(Math.sin(enemy.stride*.48)*(1-fall),enemy.hearts ? time : 0,wind,bite,recover,fall);
    for(const mat of materials) mat.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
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

export function jungleArt(junglePlan:Jungle['plan']) {
  const {group,piece}=pixelRig();
  const vines=junglePlan.vines.map(vine=>{
    const mesh=piece(hangingVine(Math.round(vine.length*22)),vine.x*22,vine.y*22,.83,12);
    const {width,height}=mesh.geometry.parameters;
    mesh.geometry.dispose();
    mesh.geometry=new T.PlaneGeometry(width,height,1,32).translate(width/2-12/22,-height/2,0);
    return {mesh,rest:mesh.geometry.attributes.position.clone(),lag:0};
  });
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
  const canopy=['kBFGk','kFLBk','kLFBk','kBFFk','kGBFk'];
  const knot=[
    '....kkkk..kLLFk..kkk','..kkLYLLkkkLFFkkkLLFkk','kLLFFFLFFLLFFLFLFLFFBGk',
    'kFFBGGGFLYLLLFFBGBBBGGk','kGBGkkFLFFBBBFLFFGkkGGk','kkk..kFFGkooydkBFGk..kk',
    '.....kFGkkpyydkkBGk','.....kk.kpocook..kk','........koyyydk','.........kkkkk'
  ];
  const tendrils=[
    '..kk..kkk..kk','..kFkBFLFkFGk','kkLFLYLLFLFBkk','kLFFBFLFBBGGBk',
    'kBGkkLFBGkkkGk','kk..kFLFBk..kk','....kBFFGk','....kkGGkk'
  ];
  // A platform overhead is the anchor. In open sky continue beyond the camera.
  // Tile the braid from its lower end so adjusting the span never stretches the pixels.
  const supports:((solid:Uint8Array)=>void)[]=[];
  function addSupport(x:number,y:number,z:number,cell?:number,angle=0) {
    const rope=piece(canopy,x*ART_PIXELS,y*ART_PIXELS,z,2,canopy.length);
    rope.rotation.z=angle;
    const texture=rope.material.map!;
    texture.wrapT=T.RepeatWrapping;
    const tie=piece(tendrils,x*ART_PIXELS,y*ART_PIXELS,.76,7,4);
    const dx=-Math.tan(angle);
    supports.push(solid=>{
      rope.visible=tie.visible=false;
      if(cell!==undefined && !solid[cell])return;
      let top=Math.floor(y);
      while(top<HEIGHT && !solid[Math.floor(x+(top-y)*dx)+top*WIDTH])top++;
      if(top<=y)return; // The swing knot itself touches the ceiling.
      if(top===HEIGHT)top+=10;
      else {
        tie.visible=true;
        tie.position.set(x+(top-y)*dx,top,tie.position.z);
      }
      rope.visible=true;
      rope.scale.y=texture.repeat.y=(top-y)*ART_PIXELS/(canopy.length*Math.cos(angle));
    });
  }
  for(const {x,y,ceiling} of junglePlan.vines) {
    if(!ceiling) addSupport(x,y,.75);
    piece(knot,x*22,y*22,.88,11,5);
  }
  if(junglePlan.id===146)for(const {left,right,top} of gardenBeds){
    for(const x of [left+.5,right-.5]){
      addSupport(x,top,.46);
      piece(tendrils,x*22,top*22,.76,7,5);
    }
  }
  for(const perch of junglePlan.patrols) {
    if(perch.kind!=='monkey') continue;
    for(const side of [-1,1]) {
      const x=perch.x+side*1.5;
      const cell=Math.floor(x)+(perch.y-1)*WIDTH;
      addSupport(x,perch.y,.46,cell);
      anchored.push({mesh:piece(knot,x*22,perch.y*22,.76,11,2),cell});
    }
  }
  for(const {x,bottom,top} of junglePlan.walls) {
    // The upper curtain still hangs from the canopy after the lower roots are cut.
    for(const offset of top-bottom>5 ? [-.24,.05,.31] : [0]) {
      addSupport(x+.5+offset,top,.49,x+(top-1)*WIDTH,offset*.32);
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
  return {group,update(state:Jungle,solid:Uint8Array,x:number,y:number,time:number){
    for(const updateSupport of supports)updateSupport(solid);
    for(const {mesh,cell} of anchored) mesh.visible=!!solid[cell];
    for(const {mesh,plant} of bushes) {
      mesh.visible=state.hasThorn(plant,solid);
      // Pulse the warm edges together along a patch, keeping the roots dark.
      const heat=.5+.5*Math.sin(time*4-plant.x*.55);
      mesh.material.color.setRGB(1+.85*heat,1+.28*heat,1);
    }
    vines.forEach((strand,i)=>{
      const {mesh,rest}=strand;
      const vine=state.plan.vines[i];
      const angle=state.held===vine ? Math.atan2(x-vine.x,vine.y-y) : .029*Math.sin(time*1.7+i);
      const held=state.held===vine;
      mesh.rotation.z=held ? angle : T.MathUtils.lerp(mesh.rotation.z,angle,.15);
      strand.lag=T.MathUtils.lerp(strand.lag,mesh.rotation.z,.09);
      const positions=mesh.geometry.attributes.position;
      const grip=held ? Math.max(1,Math.hypot(x-vine.x,y-vine.y)-state.stretch) : vine.length;
      for(let j=0;j<positions.count;j++) {
        const d=-rest.getY(j),u=Math.min(1,d/grip);
        const bow=Math.sin(u*Math.PI)*((strand.lag-mesh.rotation.z)*1.5+.09*Math.sin(time*2+i-u*3));
        const tail=Math.max(0,d-grip)*Math.sin(strand.lag-mesh.rotation.z);
        positions.setXY(j,rest.getX(j)+bow+tail,-d-(held?state.stretch*u:0));
      }
      positions.needsUpdate=true;
    });
  }};
}
