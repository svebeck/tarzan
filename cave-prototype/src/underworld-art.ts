import * as T from 'three';
import {LIQUID_FRONT} from './art.ts';
import {spritePart} from './pixel-sheet.ts';

// Background relief is drawn behind the collision layer. Each silhouette
// shares one pixel texture even when the ruin has several matching arches.
const trestle=[
  'kkbbbbbbbbbbbbbbbbbbkk','kycggccgppcgccccgcgcBk','kBccBBBBcccBBBBcBBccbk',
  'kkbBBBBbbbbbbbbBBBBbkk','.kcBbcBkk....kkBcbBck.','.kcBbbcck....kBcbBbck.',
  '.kcBk.kBck..kBck.kBck.','.kBBk..kBckkBck..kBck.','.kcbk...kBBCck...kbck.',
  '.kcbk...kcbBBk...kbck.','.kBBk..kBckkBck..kbBk.','.kcBk.kBck..kBck.kBck.',
  '.kcBkkBck....kBckkbck.','.kcbkBck......kBckbck.','.kbBBbk........kbBBbk.',
  'kmhhMmk........kmhhMmk','kmmmmmk........kmmmmmk','kdkdddk........kddkddk'
];
const web=[
  'hM...h.....M......h..M..',
  'MWh..h....M.....MM..M...',
  '..hh.Mh...M...hM...M....',
  'M...hMh..hM.MM..M.M.....',
  '.MM..hhh.hMh..MM.M......',
  'h..MM.MWhhM..M..h.......',
  '.h...M.hWWhhhM.M........',
  '.h..MM.hMhh..hh.........',
  '.hhM..hMh.hMh..hM.......',
  'M.h..h.Mh..h....MhM.....',
  '..h.M.M.h...h..M...hM...',
  '..MM.M..M....MM......M..',
  '..Mhh...h...M.M.......MM',
  '.M..h...h..M...h........',
  'M....h..hMM.....h.......',
  '.....h.Mh........M......',
  '......h.h.........M.....',
  '........M..........M....'
];
const silkPod=[
  '....M.....','....M.....','....h.....','....M.....','...mMh....',
  '..mhWMM...','.mMhMmhM..','.mhMMMmMm.','mhhhmMMhm.','mWhhMMmmm.',
  'mhhMMhhMm.','mMMhhMMmi.','.mhMMmMm..','.mMhMMmm..','..iMmmi...',
  '...imi....'
];
const wheel=[
  '.......kkkkkkk.......','....kkkggggccckkk....','...kyccBBBBBBggBck...',
  '..kgBbk..kck..kkBck..','.kyBcck..kck..kccBck.','.kckkcck.kck.kcckkBk.',
  '.kgk.kcckkckkcck.kBk.','kgBk..kccBBBcck..kbBk','kgbk..kkBmhMBkk..kbBk',
  'kcBBBBBBmhWMMBBBBBbbk','kgccccccmWgcmccccccBk','kcBBBBBBmMMmmBBBBBbbk',
  'kcbk..kkBmmmBkk..kbbk','kBBk..kccBBBcck..kbBk','.kck.kcckkckkcck.kBk.',
  '.kBkkcck.kck.kcckkBk.','.kcBcck..kck..kccBbk.','..kcBbk..kck..kkBbk..',
  '...kcccBBBBBBBBbbk...','....kkkBBcccbbkkk....','.......kkkkkkk.......'
];
const arch=[
  '.......kmhhmk.......','.....kmMhaahMmk.....','...kmhiitlltihmk....',
  '..kMhiikkaakkiiMk...','.kMhiik..kk..kiihk..','.khiik........kiimk.',
  'kMikk..........kkimk','khiik..........kiimk','khimk..........kimik',
  'kMmmk..........kmimk','kllak..........kllak','kmaik..........kmaik',
  '.khik..........kihk.','.kMik..........kimk.','.kMik..........kimk.',
  '.kmik..........kikk.','.kmik..........kimk.','.kkik..........kimk.',
  '.kmik..........kikk.','kmMMik........kiMmmk','kmmimk........kmimmk',
  'kttttk........kttttk'
];
const crystals=[
  '.........k......','........kWk.....','.......kWhk.....','.......khlak....',
  '...k..kWhlak....','..kWk.khllak....','..khlkkhlaTk..k.','..khlakhlaTkkWk.',
  '...khlkhlaTkhlk.','...khakllaThlak.','kWk.klaalaTlaTk.','khakklatlaTaTk..',
  '.khakkatlataTk..','..khakTtaaTtk...','..kTatttTtttk...','...kkkkkkkkk....'
];
const rootSprite=[
  'ttjjffjjttjjjkjt','kjfFFFkjjjFfjjt.','.kjjffFk.jfjkk..','...kjfjjkjfk....',
  '....kfkjjfk..jk.','...kfj.kfjj..k..','..kfkk.jffkj....','..jj...kjfjj....',
  '..k...kjfj.kj...','.k...kjfk...k...','.....jfk........','....kjk.........',
  '....kj..........','.....k..........'
];
const cart=[
  '......kk.....kk...','.....khMk..kkMmk..','..kkkmikMkkMmmikk.',
  '.kMihhmmMiimMmmmk.','khhhhMMMhhMMMMMmmk','kmbbbbbbbbbbbbbbbk',
  '.kccpccBBckccppck.','.kkmMMMMMMmMMMMkk.','..kBcbBccBccBcck..',
  '..kkbbbbbbbbbbkk..','...kmmk....kmmk...','...kigk....kigk...','....kk......kk....'
];

export function underworldArt(root:T.Group){
  function place(rows:string[],x:number,y:number,width:number,height=width*rows.length/rows[0].length,shade=1){
    const mesh=spritePart([rows,width*22,height*22,width*11,height*22]);
    mesh.material.color.setScalar(shade);
    mesh.position.set(x,y,-.87);
    root.add(mesh);
    return mesh;
  }
  for(const [x,y,count] of [[190,11,1],[194,11,1],[198,11,1],[231,11,3],[238,11,3],
      [472,13,2],[482,13,2],[223,39,4],[135,39,3]]){
    const span=x===223 ? 2.5 : 3;
    for(let i=0;i<count;i++)place(trestle,x,y+i*span,3.8,span,.42);
  }
  // Silk leads down the west side. Tangled roots frame the low return.
  for(const [x,top,w,side] of [[149,58,2,1],[146,60,2,-1],[151,55,2.4,-1],
      [150,49,3,1],[156,49,4,1],[176,49,3.8,-1],[184,59,2,1]]){
    const sheet=place(web,x,top-w*.75,w,w*.75,.7);
    sheet.scale.x=side;
  }
  for(const [x,top,h] of [[152,58,1.3],[143,54,1.4],[152,49,3.3],[153.4,49,2.3],[171,49,3.8]])
    place(silkPod,x,top-h,h*.5,h,.67);
  place(rootSprite,173,57,2,2,.8);
  place(rootSprite,182.5,57.2,2,1.8,.85);
  place(rootSprite,178,57,5,1.2,.8);
  // Landmarks on the prospectors’ loop, behind the diggable faces.
  place(rootSprite,166,96.8,2,2,.75);
  place(rootSprite,176,95.3,1.8,1.8,.7);
  place(trestle,189,86,8,7,.45);
  place(wheel,203,87,2.4,2.4,.65);
  place(trestle,242,88,4,3,.55);
  place(cart,240,79,2.3);
  place(trestle,195,80,5,2,.45);
  place(cart,134.5,79,2);
  place(trestle,145.5,86,5,3,.48);
  place(cart,192,15,2.4);
  place(cart,241,20,2,1.55);
  place(wheel,471,15,4,4,.65).position.z=-.66;
  place(wheel,222,40,3.8,3.8,.64).position.z=-.66;
  // Place relief between the opaque water and the moving foreground tint.
  function submerged(rows:string[],x:number,y:number,w:number,h:number){
    const mesh=place(rows,x,y,w,h);
    mesh.position.z=LIQUID_FRONT+.02;
    mesh.material.color.setHex(0x71b7bd);
    mesh.material.transparent=true;mesh.material.opacity=.54;
    mesh.material.depthWrite=false;
  }
  for(const x of [56,61,72,77])submerged(arch,x,30,4.6,5.5);
  for(const x of [424,430,440])submerged(arch,x,29,4.5,5.8);
  for(const x of [514,523,541,549])submerged(crystals,x,31,2.4,3);
  for(const [x,y,s] of [[556,95,2],[594,99,2.4],[587,84,5],[576,47,2],[591,41,3],[540,41,5]]){
    place(crystals,x,y,s);
  }
  for(const [x,y,size] of [[130,52,3],[143,55,3],[158,59,2],[428,40,3],[440,40,3],[467,29,3],[489,29,3]]){
    place(rootSprite,x,y-size,size,size,.7);
  }
}
