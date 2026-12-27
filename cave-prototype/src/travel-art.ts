import type {Character} from './emberdeep.ts';
import {recolor,spriteMap} from './pixel-sheet.ts';
import {gravityBoot,heatColors,radColors} from './hero-armour.ts';
import type {WalkCycle} from './walk-cycle.ts';

export type TravelPose=ReturnType<WalkCycle['travelPose']>;

// Each sleeve starts at the same shoulder. These are also the handle pivots
// inside the glove, measured in art pixels from that shoulder.
const sleeves=[
  {x:0,y:-7,rows:[
    '..kkk..',
    '.kwwwk.',
    'kwpppnk',
    'kwpppsk',
    'knpppsk',
    'kpppssk',
    '.ksssk.',
    '.kkkkk.'
  ]},
  {x:3,y:-7,rows:[
    '..kkkk..',
    '.kwwwnk.',
    'kwppppk.',
    'kwppppsk',
    '.kppppsk',
    '.kssppsk',
    '..kssssk',
    '...kkkk.'
  ]},
  {x:5,y:-5,rows:[
    '..kkkk....',
    '.kwwwnk...',
    'kwppppkk..',
    'knpppppnkk',
    '.kpppppssk',
    '.kssppssk.',
    '..kssssk..',
    '...kkkk...'
  ]},
  {x:8,y:-2,rows:[
    '..kkkk......',
    '.kwwwnk..kk.',
    'kwppppkkkpnk',
    'knppppppppsk',
    '.kppppppssk.',
    '.kssppsssk..',
    '..ksssssk...',
    '...kkkkk....'
  ]},
  {x:7,y:-3,rows:[
    '..kkkk.....',
    '.kwwwnk....',
    'kwppppkkkk.',
    'knpppppppnk',
    '.kppppppssk',
    '.kssppsssk.',
    '..ksssssk..',
    '...kkkkk...'
  ]},
  // Straight reach, high reach, overhead, and a folded elbow. Upward
  // sleeves start above the shoulder so the highlight stays on top.
  {x:8,y:0,rows:[
    '..kkkkkkkk..',
    '.kwwwnpppnk.',
    'kwppppppppsk',
    'knppppppppsk',
    '.kppppssssk.',
    '.ksspssskk..',
    '..kkkkkk....'
  ]},
  {x:7,y:3,top:-3,rows:[
    '.......kkk.',
    '.....kkwnpk',
    '...kkwppppk',
    '..kwnppppsk',
    '.kwwpppssk.',
    'kwppppssk..',
    'knpppssk...',
    '.kppssk....',
    '..kkkk.....'
  ]},
  {x:6,y:6,top:-6,rows:[
    '......kkk.',
    '.....kwwnk',
    '....kwpppk',
    '...kwpppsk',
    '..kwpppssk',
    '.kwpppssk.',
    '.kwwppsk..',
    'kwppppsk..',
    'knpppsk...',
    '.kppssk...',
    '..kkkk....'
  ]},
  {x:3,y:8,top:-8,rows:[
    '....kkk..',
    '...kwwnk.',
    '...kwppsk',
    '..kwpppsk',
    '..kwpppsk',
    '.knpppssk',
    '.kwpppsk.',
    '.kwpppsk.',
    'kwwppssk.',
    'knpppsk..',
    '.kppssk..',
    '..kkkk...'
  ]},
  {x:0,y:9,top:-9,rows:[
    '..kkk..',
    '.kwwnk.',
    'kwpppsk',
    'kwpppsk',
    'knpppsk',
    'knpppsk',
    'kwpppsk',
    'kwpppsk',
    'knpppsk',
    'knpppsk',
    '.kppsk.',
    '.kssk..',
    '..kk...'
  ]},
  {x:5,y:2,rows:[
    '..kkkk..kk',
    '.kwwwnkkpk',
    'kwppppppsk',
    'knpppppssk',
    '.kpppsssk.',
    '.ksspssk..',
    '..kkkkk...'
  ]},
  {x:10,y:0,rows:[
    '..kkkkkkkkkk.',
    '.kwwwnpppppnk',
    'kwpppppppppsk',
    'knppppppppssk',
    '.kppppsssssk.',
    '.ksspsskkkk..',
    '..kkkkk......'
  ]},
  {x:4,y:-3,rows:[
    '..kkkk...',
    '.kwwwnk..',
    'kwppppkk.',
    'knpppppnk',
    '.kpppppsk',
    '.ksspssk.',
    '..kkkkk..'
  ]},
] as const;

const glove=[
  '..kkk..',
  '.kgcckk',
  'kgcBBbk',
  'kBcBcBk',
  'kbBBBbk',
  '.kbbbk.',
  '..kkk..'
];

type Outfit=Character|'thermo'|'radiation';
const sleevesByHero:Record<Outfit,Record<string,string>>={
  radiation:radColors,
  thermo:heatColors,
  hearthkeeper:{},
  wayfarer:{w:'L',n:'A',p:'G',s:'q'},
  tinkerer:{w:'c',n:'e',p:'B',s:'b',g:'M',c:'i',B:'N',b:'m'}
};

// Center every frame on the shoulder so the swing trail can rotate separately.
// The glove overlaps the end of the sleeve at every angle.
function sleeveFrame(id:Outfit,frame:typeof sleeves[number]) {
  const rows=Array.from({length:28},()=>'.'.repeat(28).split(''));
  function stamp(shape:readonly string[],left:number,top:number) {
    shape.forEach((row,y)=>[...row].forEach((key,x)=>{
      if(key!=='.')rows[top+y][left+x]=key;
    }));
  }
  stamp(frame.rows,11,11+('top' in frame ? frame.top : 0));
  stamp(glove,11+frame.x,11-frame.y);
  return spriteMap(recolor(rows.map(row=>row.join('')),sleevesByHero[id]));
}

export function travelGrip(frame:number) {
  return sleeves[frame];
}

// Heel strike and toe-off use different sole silhouettes. A boot pivots
// about the same ankle as the leg solver even on a steep slope.
const boots=[
  ['....kkk...', '...kBbbk..','..kBbbk...', '.kBcck....','kBccBk....','kbBBBk....','.kyBBbk...','..kgBBk...','...kyyk...','....kk....'],
  ['..........','...kkkk...','..kBbbk...', '..kBbbk...','.kBBcckk..','.kbBBBBbk.','.kyyBBBbk.','..kgyyygk.','....kkkk..','..........'],
  null, // Reuse the outfit's flat boot.
  ['..........','..kBbbk...','..kbbbk...', '..kBBcckk.','.kbbbBBbk.','.kBBByygk.','.kcyykkk..','.kkkk.....','..........','..........'],
  ['..........','..kkk.....','..kBbk.kk.','..kBcckBk.','..kBBcByk.','..kbBByk..','..kbByk...','..kByk....','..kyk.....','..kk......']
];

// Keep the latch and bright toe on the same ankle at heel strike and toe-off.
export const gravitySteps=[
  ['...kkkk...','..kXhhZk..','.kXgyZk...','kXZZik....','kXZZik....','kXhhZk....','.kXhWZk...','..kXhWk...','...kZik...','....kk....'],
  ['..........','..kkkkk...','.kXhhZk...','.kXgyZk...','.kZZiikk..','.kXhhWXik.','.kXZZhWik.','..kkkZZik.','.....kkk..','..........'],
  ['..........','..........',...gravityBoot.map(row=>'.'+row+'.'),'..........','..........'],
  ['..........','.kXhhZk...','.kXgyZk...','.kZZiikkk.','.kXZZhWWik','.kXhhZZZik','.kZZZkkkk.','.kkkk.....','..........','..........'],
  ['..........','..kkk.....','.kXhZkkk..','.kXgykWik.','..kZZhWik.','..kZXhZk..','...kXZik..','...kZZk...','...kik....','...kk.....']
];

const bootColors:Record<Outfit,Record<string,string>>={
  radiation:{B:'m',b:'N',c:'f',y:'w',g:'y'},
  thermo:{B:'m',b:'N',c:'g',y:'h',g:'M'},
  hearthkeeper:{},wayfarer:{y:'B',g:'b',c:'g'},tinkerer:{B:'N',b:'i',c:'M',y:'h',g:'m'}
};

export function travelArt(id:Outfit,flat:readonly string[]) {
  return {
    arms:sleeves.map(frame=>sleeveFrame(id,frame)),
    boots:boots.map(rows=>spriteMap(rows ? recolor(rows,bootColors[id])
      : ['..........','..........',...flat.map(row=>'.'+row+'.'),'..........','..........']))
  };
}

export function bootFrame(angle:number) {
  return 2+Math.sign(angle)*(Math.abs(angle)>.56 ? 2 : Math.abs(angle)>.16 ? 1 : 0);
}
