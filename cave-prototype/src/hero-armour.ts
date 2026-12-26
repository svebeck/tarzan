import {recolor} from './pixel-sheet.ts';
import type {Expedition} from './exploration.ts';

// Keep the hide after a hit. Only the inset stone loses its light.
export function mantleFor(e?:Pick<Expedition,'relics'|'bearskin'>) {
  return !e?.relics.has('bearskin') ? 'none' : e.bearskin>0 ? 'charged' : 'spent';
}
export type Mantle=ReturnType<typeof mantleFor>;

const fur=[
  '....kk..kk.....',
  '...kwnkkwnkkk..',
  '..kwnppnppnwpk.',
  '.knpBpncpBpgck.',
  'kpcBccBcbkgygk.',
  '.kBcBcBbkgWLygk',
  'kBbcbBbdbkgagk.',
  'kkbdkbbkbBkgk..',
  '.kk.kbk.kbk....',
  '.....k...k.....'
];
export const mantleArt={
  charged:fur,
  spent:recolor(fur,{W:'M',L:'m',a:'N',y:'c'}),
  none:[
    '...............',
    '.....kkkkkk....',
    '....kywwyygk...',
    '...kygggggck...',
    '..kggcBBBcck...',
    '..kcbkllakbk...',
    '...kRktttkRk...',
    '...kbeRRRbk....',
    '....kkkkkk.....',
    '...............'
  ]
};

// The insulated jacket uses the same seams, cuffs and boot pivots as the
// three base costumes. The hero's hat, face, scarf and lantern stay visible.
export const heatSuit={
  body:[
    '...kkkkkkkkkkkkkk...',
    '..kywyygkggggyyggk..',
    '.kygggckbccBBccBkk..',
    '.kgBBkbkRrrkkrrRek..',
    '.kcllkbkReeggreeRk..',
    '.kcaakbkRrgwwgrrRk..',
    '.kcTTkbkRrglagrRRk..',
    '.kgBBgkkRRbggbRRbk..',
    '.kBggBbkbbRbbRbbbk..',
    '..kbbbkkygggggggck..',
    '...kkkkkBcBBccBBbk..',
    '.......kRerrrrrRRk..',
    '.......kRrrRRRRbbk..',
    '.......kbbdddddbk...',
    '........kkkkkkkk....'
  ],
  arm:['..kkkkkk......','.kyeeerkgkk...','kerrrrRkgcck..','krrRRRbkbBMmk.','.kRRbbkmNmmmk.','..kkkkkNNNNk..','.......kkkk...'],
  boot:['.krRRk..','.kRRbk..','.kyggck.','kmmNNNNk','kMhhhhMk','kkkkkkkk'],
  legs:[0x981326,0x56142a,0x202349,0xeb1422,0x981326,0x4f485f]
};

// Collar seen across both shoulders. The pack, raised arm and face are
// layered independently over this strip in the rear and pickup poses.
export const furCollar=[
  '...kk.kk......kk.kk...',
  '..kwnknpkkkkkkpnknwk..',
  '.knppncpnwnnwnpcnppnk.',
  'kpcBcpBccppppccBpcBcpk',
  '.kBcbbcBbccccbBcbBcBk.',
  'kBbbkbdbBbbbbBbdbkbbBk',
  'kkbk.kbkkbddbkkbk.kbkk',
  '..k...k..kkkk..k...k..'
];
export const heatColors={w:'y',n:'e',p:'r',s:'R',T:'r',t:'R',a:'g',B:'m',b:'N',c:'M'};
