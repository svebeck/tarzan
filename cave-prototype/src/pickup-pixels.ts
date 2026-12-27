import type {Upgrade} from './upgrades.ts';
import {weaponIcons} from './ranged-art.ts';

// A rising gold shell with a blue exhaust plume, shared with the HUD.
const ballBoostPixels=[
  '.....kkkk.....','...kkwyygkk...','..kwygccccgk..','.kwgckkWWkgck.',
  '.kyckkWWWkcck.','.kgckWWWWWWkk.','.kcckkkWWkkck.','..kBckkWWkBk..',
  '..kaBggyygBak.','.klakkggkkaLk.','.kakklWWlk.ak.',
  '.kk.kLllLk..k.','....ktlltk....','.....kaak.....','......kk......'
] as const;

export const abilityPixels={
  spin:[
    '.....kkkk.....','...kkwLLLkk...','..kwLFFfFLLk.k','.kwFjk..kFLkkk',
    '.kFjk.kk.kLLLk','kLFk.kwLk.kkkk','kLFkkwLFFk....','....kLFFjkkFLk',
    'kkkk.kFjk.kFLk','kLLLk.kk.kjFk.','kkkLFk..kjFLk.','k.kLLFffFLFk..',
    '...kkLLFFkk...','.....kkkk.....'
  ],
  roll:[
    '....kkkkkk....','..kkwyyyggkk..','.kwygcbbcgOgk.','.kygBkkkBygck.',
    'kyykktlltkccBk','kygktlWWltkgck','kgBklWwwWlkggk','kgcklWwwWlkByk',
    'kcgktlWWltkcYk','kBcBktlltkkygk','.kcgBkkkBgYgk.','.kOgycbbcgckk.',
    '..kkgOOOcckk..','....kkkkkk....'
  ],
  ballBoost:ballBoostPixels,
  gravityBoots:[
    '.kkkkk..kkkkk.','.khWXk..khWXk.','.kXZik..kXZik.','.khXXk..khXXk.',
    '.kXZZk..kXZZk.','.kXZZk..kXZZk.','.kXgYk..kXgYk.','.kZZikk.kZZikk',
    '.kXhhXk.kXhhXk','.kXXXXk.kXXXXk','.kiiiik.kiiiik','.kkkkkk.kkkkkk'
  ],
  jet:[
    '..kkk....kkk..','.khWlk..khWlk.','kWllakkkkWllak','klTTTkmmklTTTk',
    'kWllakMMkWllak','khlaatMMkhlaak','khlaakmmkhlaak','khlaakmmkhlaak',
    'klaatkmmklaatk','kTTTtkkkkTTTtk','.kMmk....kMmk.','.khMk....khMk.',
    '.kkkk....kkkk.'
  ]
};

// The same silhouettes appear inside the world pickup and the tool slot.
export const handPixels=[
  '...p.p.p....','..pppppp.p..','..spspsppp..','..spspspsp..','..spwpppsp..',
  'p.sppppppp..','sppppppppp..','.sppppppps..','..spppppss..','...ssppss...','....ssss....'
];
export const toolPixels={
  ...weaponIcons,
  pickaxe:[
    '..kkkkkk........',
    '...khWWhkk......',
    '....kkMhhWkk....',
    '......kkMhWhk...',
    '.......kbgMWhk..',
    '......kgykMMWhk.',
    '.....kgyk.kkMhk.',
    '....kcgk....kMhk',
    '...kcgk......kMk',
    '..kcgk........kk',
    '.kcgk...........',
    'kBgk............',
    'kck.............',
    'kk..............'
  ],
  shovel:[
    '...........kkk..',
    '..........kyygk.',
    '.........kyk.kgk',
    '.........kgkkgck',
    '........kgyggkk.',
    '.......kgykkk...',
    '......kgyk......',
    '..kk.kgyk.......',
    '.khWkgyk........',
    'kWWhMmk.........',
    'khhhMMmk........',
    'khhMMmk.........',
    'kMMmmk..........',
    'kmmkk...........',
    'kkk.............'
  ],
  drill:[
    '..............kk',
    '...........kkWhk',
    '.........kWhMMk.',
    '.......kkMmhMmk.',
    '.....kWhMWMhMk..',
    '....kQhhMmhMmk..',
    '..kkkUQmhhMmk...',
    '.khMkQUQMMmmk...',
    'kMk.kmUQummk....',
    'kMkkMmkUukk.....',
    '.kMmmkkuk.......',
    '..kkk..k........'
  ],
  grapple:[
    '..........kkkk..',
    '........kkWWhhk.',
    '.......khMkkkMhk',
    '......kWk....kMk',
    '......kk.....kMk',
    '...........kkhMk',
    '..........kWhmk.',
    '.........kWMMk..',
    '.......kkhMkk...',
    '......kyygk.....',
    '.....kggyk......',
    '....kWhMk.......',
    '...khMMk........',
    '...kkk..........'
  ]
};

export const pickupPixels={...toolPixels,...abilityPixels} satisfies Record<Upgrade,readonly string[]>;
