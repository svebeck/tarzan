import * as T from 'three';
import type { PatrolMonster } from './patrol-monster.ts';
import {ART_PIXELS} from './render-scale.ts';
import { deathFinish, fallPose, topple } from './death-art.ts';
import { swordSweep } from './sword-sweep.ts';

const RAISED=1.28,CUT=-1.93;

const inks:Record<string,string>={
  k:'#130e22',s:'#2e2542',b:'#524463',m:'#827995',l:'#baacb6',h:'#fbe8ca',w:'#fff8e9',
  r:'#8d1935',R:'#d53a35',o:'#ff7937',y:'#ffde65',p:'#eb9963',d:'#5b2930',c:'#a15337',
  v:'#142333',t:'#23405a',a:'#377489',i:'#86c8d0',
  n:'#211b33',u:'#37324c',f:'#514d68',g:'#73718d',j:'#a6abba',e:'#ff3920',
  G:'#153934',B:'#265340',F:'#438449',L:'#86bb3b',Y:'#d5ed65',P:'#ff5987',V:'#992d63'
};

// Each piece has a pivot in sprite pixels. All frames share the same palette.
export function pixelRig(palette=inks) {
  const group=new T.Group(),body=new T.Group();
  group.add(body);
  const materials:T.MeshBasicMaterial[]=[];
  function piece(rows:string[],x:number,y:number,z:number,px=0,py=0) {
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(...rows.map(row=>row.length));canvas.height=rows.length;
    const ctx=canvas.getContext('2d')!;
    rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(ch==='.') return;
      ctx.fillStyle=palette[ch];ctx.fillRect(i,j,1,1);
    }));
    const tex=new T.CanvasTexture(canvas);
    tex.magFilter=tex.minFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;
    const material=new T.MeshBasicMaterial({map:tex,alphaTest:.5,side:T.DoubleSide});
    materials.push(material);
    const geo=new T.PlaneGeometry(canvas.width/ART_PIXELS,canvas.height/ART_PIXELS);
    geo.translate((canvas.width/2-px)/ART_PIXELS,(py-canvas.height/2)/ART_PIXELS,0);
    const mesh=new T.Mesh(geo,material);
    mesh.position.set(x/ART_PIXELS,y/ART_PIXELS,z);
    body.add(mesh);
    return mesh;
  }
  return {group,body,materials,piece};
}

const hellhound={...inks,n:'#230e2a',u:'#431034',f:'#752042',g:'#ba2637',
  j:'#ff6731',h:'#ffd38c',e:'#ffbe18',o:'#ffea44',y:'#fffddb'};

export function forestEnemy(kind:'bandit'|'wolf',infernal=false) {
  const {group,body,materials,piece}=pixelRig(infernal ? hellhound : inks);
  const wolf=kind==='wolf';
  const legs:T.Mesh[]=[];
  let tail:T.Mesh,head:T.Mesh,blade:T.Mesh,jaw:T.Mesh,sleeve:T.Mesh;
  let sweep:ReturnType<typeof swordSweep>;
  if(wolf) {
    tail=piece([
      '...........kkk','.......kkkkfgfk','....kkkfgffuunk','..kkgjgfuunnnk',
      '...kgffunuukk','..kfuuunnnk','kkfunnknnk','kggunk.kk','.kjgk','khjk','kk'
    ],-9,13,-.03,13,2);
    // Broad haunches taper to bent hocks. The far pair stays in shadow.
    const hind=[
      '..kggffuk','..kfffuunk','..kfuunnnk','..kfuunnk','..kuunnk',
      '.kgfunk','kgfunk','.kfnk','..kukkk','..kgjjhk','..kkkkkk'
    ];
    const fore=[
      'kffgguk','kufffunk','.kuffnk','.knufnk','..kufnk',
      '..kugnk','..kufnk','..kufnk','..kffnkk','..kgjhjhk','..kkkkkkk'
    ];
    for(const far of [true,false]) {
      for(const front of [false,true]) {
        const rows=front ? fore : hind;
        const fur=far ? rows.map(row=>row.replace(/f/g,'u').replace(/[gjh]/g,'f')) : rows;
        legs.push(piece(fur,(front ? 6 : -8)+(far ? -1 : 1),10,far ? -.06 : .03,front ? 3 : 6));
      }
    }
    piece([
      '...........kk.....kk',
      '..........kkgkk..kgfkk',
      '.......kkkffgggkkfgffukk',
      '........kfgjggffggffufguk',
      '.....kkkgffffuufffuuuufunk',
      '...kkggffuuuufuuuunnufunnk',
      '..kgjgfuuufgfuufnnnugfnnnk',
      '.kgffuuuffuufuunknuffunnk',
      'kgffuffuufuuunnknuggunkjk',
      'kffuufufuunnnnnufgfunkjgk',
      'kfuufuuunnnkkknuffnnkjhhk',
      'kuuffunnnkknnnnunnnkjhjk',
      '.kfununk..kknnnnnnkjgjk',
      '.kuunnk.....kknnnkjgjk',
      '..knnk........kkkngjk',
      '...kk............kkk'
    ],-13,21,0);
    // Swept ears, a torn cheek ruff and a bright eye below the brow.
    head=piece([
    '..kk.....k',
    '..kgk...kgk',
    '..kgfk.kguk',
    '.kkgpfkgffkk',
    '..kgrpffggffk',
    '..kfnbuffgjjfk',
    '.kgfnnufgjgffgk',
    'kffnnuufgffkkgk',
    '.kunnufjjfkeoykkk',
    '..knufjhlgukkyggfkkk',
    '.kknfjhljgffkkfjlhnkk',
    'kfufjhljjggjgjjlhkkk',
    '.kfjhlhjkknnrrkkkkkk',
    'kufjhlk..kkhkhkwwhk',
    '.kjhlk.....k.k.khk',
    '..kjk...........kk',
    '..kk'
  ],7,12,.08,6,9);
    // Hinge at the cheek so the fangs stay fixed to the upper muzzle.
    jaw=piece([
      '.kkkkk.....kk','kdrRRrkkkkkhk','kfjggrrrrrhhk','.kfjhhhhhjjk','..kkgggkkkk','....kkk'
    ],1,-2,-.015,0,1);
    head.add(jaw);
    if(infernal){
      // A swept bone horn pivots with the skull above the biting jaw.
      head.add(piece([
        'kk','khkk','kwhhkk','.kwhhhkk','..khmhhmkk',
        '...kkmmmbbk','.....kkbbkk','.......kk'
      ],-11,13,.025));
      piece([
        '..k......k','..krk....krk','..kork...kork','k.kyrk..krork',
        'krkoyrkkkryork','koroyorrryorbk','.krooryoyorbbk','..krrbororbkk','...kkbrbrkk'
      ],-11,26,-.01);
    }
  } else {
    for(const x of [-4,3]) legs.push(piece([
      'kttttk','kaattk','kttvvk','ktvvvk','kssssk','kcccdk','kcdddk','kdddckk','kdcddcdk','kkkkkkkk'
    ],x,10,-.04,3,0));
    piece([
    '..kkkkkkkkkkk',
    '.kBFFGnnnsGBBk',
    'kLFFGBGnnGBFBGk',
    'kFFGBBGnnGBFBGk',
    'kBGBBGcGGByFBGk',
    '.kGBGpcGFyGBGk',
    '.kFGpcGBBGGBGk',
    '.kBpcGBBBGGBGk',
    '.kpccccoyoccck',
    '.kcddddoyodddk',
    '.kGBGGGGGGGBBk',
    'kFFBGnnnnGFFBGk',
    'kBBGkknnkkGBBGk',
    '.kkk..kk..kkk'
  ],-8,21,0);
    piece(['......kkkkk','...kkkRRrrk','.kkRRrrrkk','kRrrkkk','.kkk'],-5,19,-.02,10,1);
    head=piece([
    '......kkkkkk',
    '....kkLLLFFFkk',
    '...kLLFFLFFFBGk',
    '..kLFFBBFLLLFFGk',
    '.kFFBGBBBBBBBBGk',
    '.kFBGkkccppcckk',
    '.kBGkcpkkcppkkk',
    'kFFGkpphykkpykk',
    'kFBGkdccckkkkkk',
    '.kBGkknsnnssuuk',
    '.kGGkbffusssssk',
    '.kGkksuuunnnnk',
    '..kBknsssnkkk',
    '...kkknnkk',
    '....kkk'
  ],0,22,.03,8,12);
    sleeve=piece(['.kkkkkkkkk','kaaaaattkkk','kaattttvccck','kttttvvvddck','.kvvvvkkkkk','..kkkk'],1,17,.05,0,3);
    sweep=swordSweep(body,33,RAISED,CUT);
    blade=piece([
      '......k','.....kwk','....kiwk','....kiwk','....kiwk',
      '....kiwk','....kwhk','....kwhk','....kwhk','....kwhk','....kwhk','....khmk',
      '....khmk','....khmk','....kmik','....kmik','....kbmk','..kkkkkkkk','..kyoccooyk',
      '...kkcckk','.kkccpck','kaccdcdk','kttddkk','.kkkkck','....kyk','....kkk'
    ],7,15,.07,5,21);
    blade.name='bandit-sword';
  }
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const fallen=fallPose(enemy.collapse),brace=enemy.guardPose;
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    const hit=enemy.rules.windup;
    const wind=T.MathUtils.smoothstep(t,0,hit-.14),strike=T.MathUtils.smoothstep(t,hit-.14,hit+.02);
    const reset=1-T.MathUtils.smoothstep(t,hit+.09,hit+.48);
    const leap=Math.sin(strike*Math.PI);
    const walk=enemy.canAttack || (wolf ? t>hit+.15 : t>=0 && t<hit-.16) ? Math.sin(enemy.stride*(wolf ? .59 : .43)) : 0;
    group.position.set(enemy.x,enemy.y,1.04);
    group.scale.set(enemy.facing,1,1);
    group.rotation.z=enemy.facing*enemy.stagger*.58;
    legs.forEach((leg,i)=>leg.rotation.z=(i===0 || i===3 ? -1 : 1)*walk*.49+(i%2 ? 1 : -1)*leap*.56);
    if(wolf) {
      const crouch=wind-strike,bite=T.MathUtils.smoothstep(t,hit-.045,hit+.015);
      const snarl=wind*(1-bite);
      // Lower the shoulders and bare the teeth before the actual damage frame.
      body.rotation.z=-.075-.12*crouch+.12*leap;
      body.position.y=(1.5+Math.abs(walk)*.5)/22-.065*crouch+.16*leap-.03*brace;
      // Keep the paws planted as the shoulders dip into the snarl.
      for(const leg of legs) {
        leg.position.y=10/22-leg.position.x*body.rotation.z+.065*crouch;
      }
      tail.rotation.z=.12+.08*Math.sin(time*5)+.22*crouch-.43*leap;
      head.position.x=(7+2*leap)/22;
      head.rotation.z=.05+.035*Math.sin(time*5)+.2*snarl-.16*bite*reset;
      jaw.rotation.z=-.13-.05*Math.sin(time*6)-.48*snarl+.13*bite*reset;
      if(!enemy.hearts) {
        body.position.y-=fallen*.29;
        head.rotation.z=-fallen*.56;
        tail.rotation.z=fallen*.62;
        legs.forEach((leg,i)=>leg.rotation.z=(i%2 ? 1 : -1)*fallen*1.39);
      }
    } else {
      // Draw the hand behind the hood, then sweep the full arm through chest
      // height on the damage frame. The blade and trail share the shoulder.
      const cut=T.MathUtils.smoothstep(t,hit-.145,hit+.046);
      const weight=T.MathUtils.smoothstep(t,0,hit-.18)*reset*(1-brace);
      const angle=T.MathUtils.lerp(RAISED,CUT,cut);
      const lean=weight*(.16-.30*cut);
      body.position.y=.045*Math.abs(walk)-.06*brace;
      body.rotation.z=lean;
      for(const leg of legs) leg.position.y=10/22-leg.position.x*lean;
      head.rotation.z=.034*Math.sin(time*4)-brace*.2-lean*.7;
      blade.rotation.z=T.MathUtils.lerp(-.61+walk*.16+.42*brace,angle,weight);
      const dx=T.MathUtils.lerp(6+brace*2,-Math.sin(angle)*12,weight);
      const dy=T.MathUtils.lerp(-2+brace,Math.cos(angle)*12,weight);
      blade.position.set((1+dx)/22,(17+dy)/22,.07);
      sleeve.rotation.z=Math.atan2(dy,dx);
      sleeve.scale.x=Math.hypot(dx,dy)/12;
      sweep(cut,T.MathUtils.smoothstep(t,hit-.045,hit+.21));
      if(!enemy.hearts) {
        topple(group,enemy,.75,.36);
        head.rotation.z=-.22*fallen;
        blade.rotation.z=-.61+fallen*.78;
        legs[1].rotation.z=.54*fallen;
      }
    }
    for(const mat of materials) mat.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}

// A crested forest jay. Pin the striped flight feathers to one shoulder
// through the upstroke, glide, downstroke and tucked dive.
export function forestJay(){
  const {group,piece,materials}=pixelRig({...inks,B:'#254594',A:'#327de0',T:'#65d9ff',W:'#cefbff'});
  const finish=deathFinish(group);
  piece([
    '.............kkk',
    '..............kTkkk',
    '...............kWTTAkk',
    '.............kkATTAABWk',
    '............kTAABBBBBBWk',
    '.........kkkAABkkkwwkykk',
    '.......kkTAABkkhwwhkkkookk',
    '.....kkAABBkkkllwwwkkyyyoook',
    '...kkAABBtttkkklwwwkkookkkk',
    '.kkTABBttttBBkkkllkkk',
    'kWwBBkkkBBBiiiikkkkk',
    '.kkk..kAAiWWwwwhllk',
    '.....kiWwwwwhhhllk',
    '...kkBBkkhlllmkkk',
    '..kTBkk..kkkkk',
    '.kkkk.....kokok',
    '..........k.k.k'
  ],-15,10,.02);
  const frames=[
    piece([
      'kkk..kk','kTWkkkTk','.kTWTkWTk','.kATWTWTkkk','..kABTkWTATk',
      '..kBBkTkWTABk','...kWWkBBTAAk','...kBBWkkBAATk','....kBBWWkBTTk',
      '....kAABBkBAAAk','.....kTTAATTTTk','......kkAAABAAk','........kkBBBk','..........kkk'
    ],-13,17,.03),
    piece([
      '.kkkkkkkkkk','..kTWTkkWTTkkkk','...kTBBkkBBTTAAkk','kkkkBBWWkkBBTTAAAk',
      '.kkTTABBWWkkBATTTAk','...kkTTTABBkBAAAABk','.....kkkTTAAABBBkk','........kkkkkkkk'
    ],-17,8,.03),
    piece([
      '..........kkkkk','.......kkkTTTAk','.....kkTTAAABBBk','....kWTAAABBBBBk',
      '...kTAAABBkkWWkk','..kTABBkkWWkBBk','.kABBkkWWkBBBBk','kWkkWWkBBBAAkk',
      'kkTTkBBBAAkkk','.kkkTTTAkk','..kWTTkk','..kkkk'
    ],-14,4,.03),
    piece([
      '...........kkk','.......kkkkWTTAkk','...kkkkTTAABBBBAk','kkkTBkkWWkkBAAABk',
      '.kWWkBBBBBkkkBBk','..kkkTTAAABkkkk','.....kkkkkk'
    ],-15,5,.03)
  ];
  return {group,update(m:PatrolMonster|null,_time:number){
    group.visible=!!m?.visible;
    if(!m?.visible)return;
    group.position.set(m.x,m.center.y,1.1);
    group.scale.x=m.facing;
    group.rotation.z=m.facing*Math.PI*fallPose(m.collapse);
    const t=m.poseTime*1.52;
    const frame=Math.sin(t)<0 && Math.cos(t)>.42 ? 3 : [0,1,2,1][Math.floor(m.poseTime*15)%4];
    frames.forEach((wing,i)=>wing.visible=i===frame);
    for(const material of materials)material.color.setScalar(1+m.hitFlash*5);
    finish.enemy(m);
  }};
}
