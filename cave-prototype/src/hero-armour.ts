import {recolor} from './pixel-sheet.ts';
import type {Expedition} from './exploration.ts';
import type {Game} from './game.ts';

// Keep the hide after a hit. Only the inset stone loses its light.
export function mantleFor(e?:Pick<Expedition,'relics'|'bearskin'>) {
  return !e?.relics.has('bearskin') ? 'none' : e.bearskin>0 ? 'charged' : 'spent';
}
export type Mantle=ReturnType<typeof mantleFor>;

export type HeroArmour={
  heat:boolean;
  mantle:Mantle;
  boots:boolean;
  tank:boolean;
  face:'dry'|'regulator'|'mask';
};
export const baseArmour:HeroArmour={heat:false,mantle:'none',boots:false,tank:false,face:'dry'};

// Use the movement state, including Story's automatic boot switch.
// Swimming at the surface counts, walking on the seabed does not.
export function armourFor(game:Pick<Game,'expedition'|'goldshaft'|'weighted'|'swimming'>,previous=baseArmour):HeroArmour {
  const e=game.expedition,boots=game.weighted,mantle=mantleFor(e);
  const heat=!!game.goldshaft?.thermo || !!e?.relics.has('thermo');
  const tank=game.swimming && (!!game.goldshaft?.scuba || !!e?.relics.has('tank'));
  const face=game.swimming && e?.relics.has('mask') ? 'mask' : tank ? 'regulator' : 'dry';
  if(heat===previous.heat && mantle===previous.mantle && boots===previous.boots &&
    tank===previous.tank && face===previous.face)return previous;
  return {heat,mantle,boots,tank,face};
}

// Match the blue enamel, brass latch and steel toes on the pickup.
export const gravityBoot=[
  'kXhhZk..','kXgyZk..','kZZiikk.','kXhWWXik','kXZZZZik','kkkkkkkk'
];
export const gravityHeel=['.kkkk.','kXhhZk','kXgyZk','kZZZik','khMMMk','kkkkkk'];

// A slim cylinder beside the jet nozzles, with a brass valve and two bands.
export const airTank=[
  '..kkkk..','..kygk..','...kk...','..kMMk..',
  '.khWWMk.','kWllaaTk','khlaatTk','kyyyggck',
  'kWlaaTTk','khlaaTTk','khlaaTtk','khlaaTtk',
  'kMaaTTtk','kyyggcck','kMaTTttk','kMTtttok',
  '.kMmmmk.','..kkkk..'
];
export const regulator=[
  '..........kkkk..',
  '.........khMMmk.',
  '........kMklakmk',
  'kk......kMkatkmk',
  'kmkk...kkmMmmmk.',
  '.kMmkkkmMkggkk..',
  '..kkMMmmk.kk....',
  '....kkkk........'
];
export const diveMask=[
  '........kkkkkkkk.',
  'kkkkkkkkywwyyyggk',
  'kMmmkkkyglWlllagk',
  'kNNNgggyagllaaTgk',
  'kkkkkkkykaaaTTtgk',
  '.......kgTTtttkgk',
  '........kggggggk.',
  '.........kkkkkk..'
];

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
