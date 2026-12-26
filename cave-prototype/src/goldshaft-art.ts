import * as T from 'three';
import {spritePart,spriteMap} from './pixel-sheet.ts';
import {enhancements,chest} from './depths-art.ts';
import {pickupPixels} from './pickup-pixels.ts';
import {safetyPixels} from './exploration-art.ts';
import {rareVeins,counter,mineWidth,mineHeight,firstStop,liftX,stopSpacing} from './goldshaft.ts';
import type {Game} from './game.ts';

const vein=[
  '..............','.........bbb..','..bb....bywgb.','.bgyb...bggcb.',
  '.bccb....bcb..','..b..bbbb.....','....bywwgb....','...byyygcb....',
  '...bgggccb.bb.','....bccbb.bycb','..bb.bb....bb.','.bygb.........',
  '.bcb..........','..............'
];
// The same 14-pixel footprint reads as nuggets, crystal points, a pale
// concentric opal and an angular ruby even outside the miner's lamp.
const deposits=[vein,[
  '..............','.......kk.....','......kWQk....','..k...khQUk...',
  '.kQk..kQQUk.k.','.kWUk.kQUukkQk','..kQUkkQUukQUk','..kQUUkUukQUk.',
  '...kQUkUukUuk.','..kkUUuUuUuk..','.kQUkUuuukk...','..kk.kkkk.uk..',
  '..........k...','..............'
],[
  '..............','..tt.....tt...','.tLlt...tWt...','..tt.ttttt....',
  '....tWhLLlt...','...tWLLlaalt..','..tWLlaTTalt..','..tLlatLlalt..',
  '..tLLaaaalTt..','...tlLLllTt...','..t.ttTTtt....','.tlt..tt..tt..',
  '..t......tlt..','..........t...'
],[
  '..............','...kk.........','..kYOk..kkkk..','...kk..kperrk.',
  '.......krrRk..','...kkkk.kkk...','..kWpYYkk.....','.kYOeeerrk..k.',
  '.kOerrrRRkkYek','..kerrRRk..kk.','...krRRk......','....kRk..krk..',
  '.....k....k...','..............'
],[
  '......kk......','.....khhk.....','....khWLlk....','...khWWWllk...',
  '..kWWLLLllak..','.khLLLlllaaTk.','kWLLWllllaaTTk','klLlWWWhlaaTTk',
  '.klllhllaaTTk.','..klllaaaTTk..','...kalaaTTk...','....kaTTTk....',
  '.....kTTk.....','......kk......'
],[
  '....kkkkkk....','..kkhWWWWhkk..','.khWhWWWhhhhk.',
  '.kWWhWWWhhhMk.','khWhhhhhhhhMMk','kWWhhhhhhMMMMk','kWhhhhhhMMMXXk',
  'khhhhhMMMMXXXk','khhhMMMMXXXXZk','kMhMMMXXXXZZZk','.kMMXXXXZZZik.',
  '.kXXXXZZZZiik.','..kkZZZiiikk..','....kkkkkk....'
],[
  '......kk......','..kk.kYYk.kk..','..kYkgwwgkYk..','...kywWWwyk...',
  '..kgwWwwwwgk..','.kYywyyyyyyYk.','kYYwyygggggYYk','kggyygggOOOggk',
  '.kgYggOOOeegk.','..kggOOeeerk..','...kgOeeerk...','..krkrerrkrk..',
  '..kk.krrk.kk..','......kk......'
]];
const counterArt=[
  '..kk......................kk..','..kgkkkkkkkkkkkkkkkkkkkkkkgk..',
  '.kgyyyyyyyyyyyyyyyyyyyyyyyygk.','.kBBcBBBBBBBBBBBBBBBBBBBBcBBk.',
  'kcccrrrppprrrppprrrppprrrcccck','kBBbRRRsssRRRsssRRRsssRRRbBBk',
  '.kvkbbbvvvbbbvvvbbbvvvbbbkkvk.','..kBk....................kBk..',
  '..kck....................kck..','..kBk....................kBk..',
  '..kBk....................kBk..','..kBk....................kBk..',
  '..kBk....................kBk..','..kBk....................kBk..',
  '..kBk....................kBk..','..kBk....................kBk..',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.','kggggggggggggggggggggggggggggk',
  'kcBBBBBBBBBBBBBBBBBBBBBBBBBBck','kbbbbbbbbbbbbbbbbbbbbbbbbbbbbk',
  '.kkBckBBcBbBBcBbBBcBbBBcBkBkk.','.kygckBbcBbBBcBbBBcBbBBcBkygk.',
  '.kcbckBbcBbBBcBbBBcBbBBcBkcbk.','.kbbbkBbbbbbBbbbbbBbbbbbbkbbk.',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.'
];

// Riveted iron cage with a brass crown and a pilot light. The same cutout
// frames the rider in the shaft and marks the actual landing in the mine.
function cage(lit:boolean){
  const rail=[
    'kMmmmmddk','khMMMMmmk','kMmdmmddk','kMmddmddk',
    'kmMmmmmmk','kdhhMMmdk','kdMmmmdvk','kdddddddk',
    'kMmmmmdvk','kMmddmdvk','kMmddmdvk','kmmddmdvk'
  ];
  const crown=[
    '...........kkk........kkk...........',
    '..........kmMmk......kmMmk..........',
    '........kkkmMdmkkkkkkmMdmkkk........',
    '.......kBBBBBBccccccccBBBBBBk.......',
    '......kcgygggggyyyyyygggggygck......',
    '.....kccBBBBBBbBBBBBBbBBBBBBcck.....',
    '....kBBbbkkkkkkkkkkkkkkkkkkbbBBk....'
  ];
  const light=[
    'kkkkkkkkkkkkkk','kcyyyyyyyyyyck','kcBbbbbbbbbBck',
    'kbvk......kvbk','kbvk......kvbk','kbvk......kvbk',
    'kbvk......kvbk','kbvk......kvbk','kbvk......kvbk',
    'kbbkkkkkkkkbbk','kkcggggggggckk','..kkkkkkkkkk..'
  ];
  const wheel=[
    '....kkkkkk....','..kkhMMMmmkk..','.khMmdddddmk..',
    '.kMddkkkkdmMk.','kMddkcyygkdmkk','khdkgyggcckdmk',
    'kMdkcgMMgbkdmk','kmvkbcmmbbkvdk','kmdkbbccBbkdMk',
    'kkmdkbBBbkdmkk','.kMmdkkkkdmMk.','.kkMmddddmmkk.',
    '..kkmMMMMmkk..','....kkkkkk....'
  ];
  const rows=wheel.map(row=>'.'.repeat(16)+row+'..'+[...row].reverse().join('')+'.'.repeat(16));
  rows.push(...crown.map(row=>row.padStart(49,'.').padEnd(62,'.')));
  rows.push('k'.repeat(62),'k'+'h'.repeat(60)+'k');
  for(let i=0;i<54;i++){
    const side=rail[i%12];
    let middle=i<6?'m'.repeat(44):i<9?'d'.repeat(44):'vddv'.repeat(11);
    if(i>10 && i<51){
      const gap=Math.min(19,Math.abs(i-31));
      const brace='kmi';
      middle=middle.slice(0,19-gap)+brace+middle.slice(22-gap,22+gap)+brace+middle.slice(25+gap);
    }
    if(i<light.length){
      const lamp=light[i].replace('......',lit?'lWLLLl':'gyyygc');
      middle=middle.slice(0,15)+lamp+middle.slice(29);
    }
    rows.push(side+middle+[...side].reverse().join(''));
  }
  rows.push('k'.repeat(62),'k'+'g'.repeat(60)+'k','k'+'ggBBbb'.repeat(10)+'k','k'+'b'.repeat(60)+'k','k'.repeat(62));
  return rows;
}
export const cabin=cage(true);
const unpowered=cage(false);
const standard=[
  'kgggggggggggggggk','kBBcccccccccccBBk','..kbbbbbbbbbbbk..',
  '..kgRRRRRRRRRgk..','..kcRRbbbbbRRck..','..kcRbwwwwwbRck..',
  '..kcbwwwwwwwbck..','..kcbwkkwkkwbck..','..kcbwkkwkkwbck..',
  '..kcRbhhkhhbRck..','..kcRbhhhhhbRck..','..kcRRbhbhbRRck..',
  '..kcRRRbbbRRRck..','..kcRRRRRRRRRck..','..kcgRRRRRRRgck..',
  '..kbcgRRRRRgcbk..','...kbcgRRRgcbk...','....kbcgRgcbk....',
  '.....kbcgcbk.....','......kbcbk......','.......kbk.......'
];

export function goldshaftArt({valley,cottage,basalt}:{valley:T.Texture;cottage:T.Texture;basalt:T.Texture}){
  const root=new T.Group(),base=new T.Group();
  const sky=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:valley,transparent:true,depthWrite:false}));
  // A cool rock backdrop replaces the distant lava in cold galleries.
  const lining=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:basalt,transparent:true,depthWrite:false}));
  const tint=[0x86583f,0x995bdd,0x55bef5,0xff653b].map(c=>new T.Color(c));
  const opacity=[.73,.80,.97,0];
  root.add(lining);
  const ground={value:0};
  sky.material.onBeforeCompile=shader=>{
    shader.uniforms.groundY=ground;
    shader.vertexShader='varying float altitude;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\naltitude=(modelMatrix*vec4(position,1.)).y;');
    shader.fragmentShader='varying float altitude;uniform float groundY;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a*=smoothstep(-2.,.25,altitude-groundY);\n#include <opaque_fragment>');
  };
  const lodge=new T.Mesh(new T.PlaneGeometry(6,5.25),new T.MeshBasicMaterial({map:cottage,alphaTest:.5}));
  lodge.position.set(98,2.55,-.6);
  base.add(lodge);
  const landings=Array.from({length:Math.ceil(mineHeight/stopSpacing)+1},()=>[unpowered,cabin].map(rows=>{
    const part=spritePart([rows,62,rows.length,31,rows.length]);
    root.add(part);
    return part;
  }));
  const items=counter.map(s=>{
    const stand=spritePart([counterArt,60,50,30,50]);
    stand.position.set(s.x,0,-.35);
    base.add(stand);
    const upgraded=enhancements[s.kind==='jet'?'twin':s.kind==='drill'?'cooler':'hammer'];
    const stock=s.kind==='protection' ? safetyPixels : [pickupPixels[s.kind],upgraded];
    return stock.map(rows=>{
      const item=spritePart([rows,rows[0].length*1.35,rows.length*1.35,rows[0].length*.675,rows.length*1.35]);
      item.position.set(s.x,.88,-.15);
      base.add(item);
      return item;
    });
  });
  const shape=new T.PlaneGeometry(14/22,14/22);
  const treasure=new T.InstancedMesh(new T.PlaneGeometry(30/22,20/22),
    new T.MeshBasicMaterial({map:spriteMap(chest),alphaTest:.5}),80);
  const banners=new T.InstancedMesh(new T.PlaneGeometry(34/22,42/22),
    new T.MeshBasicMaterial({map:spriteMap(standard),alphaTest:.5}),8);
  treasure.frustumCulled=banners.frustumCulled=false;
  root.add(treasure,banners);
  const ores=deposits.map(rows=>{
    const mesh=new T.InstancedMesh(shape,new T.MeshBasicMaterial({map:spriteMap(rows),alphaTest:.5}),1024);
    mesh.frustumCulled=false;
    return mesh;
  });
  root.add(sky,base,...ores);
  const matrix=new T.Matrix4();
  let last:Game|undefined,revision=-1,ox=0,oy=0,cacheCount=-1;
  function update(game:Game,cx:number,cy:number,hw:number,hh:number){
    const mine=game.goldshaft;
    root.visible=!!mine;
    if(!mine)return;
    const floor=mine.surface;
    const first=Math.max(0,Math.ceil((floor-mineHeight-firstStop)/stopSpacing));
    landings.forEach(([off,on],i)=>{
      const d=i===0 ? 0 : firstStop+(first+i-1)*stopSpacing;
      const live=d===0 ? mine.stations.size>1 : mine.stations.has(d);
      const visible=Math.abs(floor-d-cy)<hh+4;
      off.visible=visible && !live;
      on.visible=visible && live;
      if(visible)(live ? on : off).position.set(liftX,floor-d,-.24);
    });
    const d=floor-cy;
    const from=mine.gem(d-5),to=mine.gem(d+5);
    let mix=0;
    if(from!==to){
      let edge=Math.floor(d-5)+1;
      while(edge<=d+5 && mine.gem(edge)===from)edge++;
      mix=T.MathUtils.smoothstep(d,edge-5,edge+5);
    }
    lining.material.color.lerpColors(tint[from],tint[to],mix);
    lining.material.opacity=T.MathUtils.lerp(opacity[from],opacity[to],mix);
    lining.visible=lining.material.opacity>0;
    lining.scale.set(hw*2+1,hh*2+1,1);
    lining.position.set(cx,cy-4/7,-4);
    basalt.repeat.set(lining.scale.x/16,lining.scale.y/16);
    basalt.offset.set((cx*.45-lining.scale.x/2)/16,(-d*.45-lining.scale.y/2)/16);
    ground.value=floor;
    sky.visible=floor-cy<hh+3;
    sky.position.set(cx,cy,-3);
    const h=Math.max(hh*2.15,hw*1.16);
    sky.scale.set(h*1.86,h,1);
    sky.material.map!.offset.x=(cx-115)*.001;
    base.visible=floor-cy<hh+1;
    base.position.y=floor;
    if(base.visible)items.forEach(([original,upgrade],i)=>{
      const stall=counter[i],stocked=!!mine.next(game,stall);
      original.visible=stocked && (stall.kind==='protection' ? !mine.scuba : !game.owned.has(stall.kind));
      upgrade.visible=stocked && !original.visible;
    });
    const {x,y}=game.player.translation();
    if(last===game && revision===game.cave.revision && cacheCount===mine.caches.length &&
       Math.abs(x-ox)<12 && Math.abs(y-oy)<12 && !game.bossEnding)return;
    cacheCount=mine.caches.length;
    treasure.count=banners.count=0;
    for(const c of mine.caches){
      treasure.setMatrixAt(treasure.count++,matrix.makeTranslation(c.x,c.y+10/22,-.12));
    }
    for(const m of game.monsters){
      if(!m.boss || !m.hearts)continue;
      const {x,y,left,right}=m.spawnPoint;
      banners.setMatrixAt(banners.count++,matrix.makeTranslation(x>mineWidth/2 ? left-1 : right+1,y+2,-.12));
    }
    treasure.instanceMatrix.needsUpdate=banners.instanceMatrix.needsUpdate=true;
    ox=x;oy=y;
    last=game;revision=game.cave.revision;
    for(const gems of ores)gems.count=0;
    for(let j=Math.max(0,Math.floor(y)-36);j<Math.min(mineHeight,y+36);j++){
      const ordinary=ores[mine.gem(floor-j-1)];
      for(let i=Math.max(0,Math.floor(x)-48);i<Math.min(mineWidth,x+48);i++){
        const n=mine.ore[i+j*mineWidth];
        if(!n)continue;
        const gems=n<rareVeins[0].value ? ordinary : ores[4+rareVeins.findIndex(v=>v.value===n)];
        if(gems.count>=gems.instanceMatrix.count)continue;
        matrix.makeRotationZ((i+j)%2?Math.PI:0).setPosition(i+.5,j+.5,.88);
        gems.setMatrixAt(gems.count++,matrix);
      }
    }
    for(const gems of ores)if(gems.count)gems.instanceMatrix.needsUpdate=true;
  }
  return {root,update};
}
