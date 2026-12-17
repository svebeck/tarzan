import * as T from 'three';
import { MONSTER_CRUMBLE_PROGRESS, type PatrolMonster } from './patrol-monster.ts';

const inks:Record<string,string>={
  k:'#130e22',s:'#2e2542',b:'#524463',m:'#827995',l:'#baacb6',h:'#fbe8ca',w:'#fff8e9',
  r:'#8d1935',R:'#d53a35',o:'#ff7937',y:'#ffde65',p:'#eb9963',d:'#5b2930',c:'#a15337',
  v:'#142333',t:'#23405a',a:'#377489',i:'#86c8d0'
};

// Each piece has a pivot in sprite pixels. All frames share the same palette.
export function forestEnemy(kind:'bandit'|'wolf') {
  const group=new T.Group(),body=new T.Group();
  group.add(body);
  const materials:T.MeshBasicMaterial[]=[];
  function piece(rows:string[],x:number,y:number,z:number,px=0,py=0) {
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(...rows.map(row=>row.length));canvas.height=rows.length;
    const ctx=canvas.getContext('2d')!;
    rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(ch==='.') return;
      ctx.fillStyle=inks[ch];ctx.fillRect(i,j,1,1);
    }));
    const tex=new T.CanvasTexture(canvas);
    tex.magFilter=tex.minFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;
    const material=new T.MeshBasicMaterial({map:tex,alphaTest:.5,side:T.DoubleSide});
    materials.push(material);
    const geo=new T.PlaneGeometry(canvas.width/22,canvas.height/22);
    geo.translate((canvas.width/2-px)/22,(py-canvas.height/2)/22,0);
    const mesh=new T.Mesh(geo,material);
    mesh.position.set(x/22,y/22,z);
    body.add(mesh);
    return mesh;
  }
  const wolf=kind==='wolf';
  const legs:T.Mesh[]=[];
  let tail:T.Mesh,head:T.Mesh,blade:T.Mesh;
  if(wolf) {
    tail=piece([
      '..........kkkk','.....kkkkkmmmbk','...kkmllmmmmmbk','..kmmmmmbbbssk',
      '.klmmmbsskkk','klmmbsk','kllbsk','khhsk','khsk','kkk'
    ],-9,11,-.03,13,3);
    for(const x of [-9,7,-7,8]) legs.push(piece([
      'kbbbk','kmmbk','kmbsk','kmbsk','.kbsk','.kbsk','.klbk','.khhlk','.kkkkk'
    ],x,8,legs.length<2 ? -.06 : .04,2,0));
    piece([
      '...................kkk','..............kkkkkmmbkk','....kkkkkkkkkkmmmmllmmbk',
      '..kkllmmmmmmmmllmmmbbsk','.kmmmmbbbmmmmbbmmbbssklk','kmmmbbbbbbbbbbssbbsklllk',
      'kmbbbssbbbbsssssksklllhk','kmbbsksbsbsssbssskllhhk','kbbskskssssbblbssblhhk',
      '.ksk...kkksklllbblhhk','..k.......kkkkklblhk','...............kkk'
    ],-12,16,0);
    head=piece([
      '.kk......kk','.kmkk...kmk','.kmlbkkkmmbk','.kmrblmmmllmk','kkbbmmmmmmlmbk',
      '.kmmmblbbbbbmk','kmbbbskkoykblk','kmbbslhkkklhlkkk','kkbblhhhhhhhlhkkk',
      '.kblhlhsbbbkkkksk','klhhlhkkrkhhkkk','.klhlklbhkkk','..klk.kkkk','..kk'
    ],8,13,.08,4,8);
  } else {
    for(const x of [-4,3]) legs.push(piece([
      'kttttk','kaattk','kttvvk','ktvvvk','kssssk','kcccdk','kcdddk','kdddckk','kdcddcdk','kkkkkkkk'
    ],x,10,-.04,3,0));
    piece([
      '....kkkkkkkkkk','..kkaaattvvtttk','.kaaatttttvvatk','kattvvcctvvvttk',
      'ktttvcpctttttvk','ktvvcpctttttvvk','kvvcpcttttttvvk','kvccctttttvvvkk',
      '.kddddddyyyddk','.kcccccoykyook','kvtvvvvdyyydvk','ktvvvttttttvvk','kvvkkvvkkttvvk','kkk..kk..kkkkk'
    ],-8,21,0);
    piece(['......kkkkk','...kkkRRrrk','.kkRRrrrkk','kRrrkkk','.kkk'],-5,19,-.02,10,1);
    head=piece([
      '......kkkkkk','....kkaaaattkk','...kaaiiaaatttk','..kaaattttttaatk',
      '.katttvvvvtttaatk','.ktvvvkkkkkkkttak','kttvvkddpppppkkak','ktvvkdddkpppkpkk',
      'ktvvkdkyykpkyyk','ktvvkrkkkrrrkkk','.kvkrRRRRRRRRrk','.krrroooRRRRrk',
      '..kRRRrrrRRrrk','...krrRRrrrrk','.....kkkkkkk'
    ],0,22,.03,8,12);
    blade=piece([
      '.....kk','....kwhk','....kwhk','....kwhk','....kwhk','....kwhk','....khmk',
      '....khmk','....khmk','....kmik','....kmik','....kbmk','..kkkkkkkk','..kyoccooyk',
      '...kkcckk','.kkccpck','kaccdcdk','kttddkk','.kkkkck','....kyk','....kkk'
    ],2,15,.07,2,16);
  }
  const ash=new T.Color(0x44404c);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const fade=T.MathUtils.smoothstep(enemy.defeat,MONSTER_CRUMBLE_PROGRESS,1);
    const fallen=enemy.collapse,brace=enemy.guardPose;
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    const hit=enemy.rules.windup;
    const wind=T.MathUtils.smoothstep(t,0,hit-.14),strike=T.MathUtils.smoothstep(t,hit-.14,hit+.02);
    const reset=1-T.MathUtils.smoothstep(t,hit+.09,hit+.48);
    const leap=Math.sin(strike*Math.PI);
    const walk=enemy.canAttack ? Math.sin(enemy.stride*(wolf ? .59 : .43)) : 0;
    group.position.set(enemy.x,enemy.y+fallen*.18,1.04);
    group.scale.set(enemy.facing*(1-fade),1-fade,1);
    group.rotation.z=enemy.facing*(fallen*1.52+enemy.stagger*.58);
    body.position.y=.045*Math.abs(walk)-(wind-strike)*.11+leap*.21-.06*brace;
    body.rotation.z=reset*(wind*.13-strike*.27);
    head.rotation.z=.034*Math.sin(time*4)-brace*.2+leap*.24;
    legs.forEach((leg,i)=>leg.rotation.z=(i===0 || i===3 ? -1 : 1)*walk*.49+(i%2 ? 1 : -1)*leap*.56);
    if(wolf) tail.rotation.z=.18*Math.sin(time*6)-leap*.48;
    else blade.rotation.z=T.MathUtils.lerp(-.61+walk*.16+(wind*1.56-strike*2.7)*reset,-.19,brace);
    for(const mat of materials) mat.color.setHex(0xffffff).lerp(ash,fallen).multiplyScalar(1+enemy.hitFlash*5);
  }};
}
