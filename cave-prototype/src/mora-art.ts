import type {StockId} from './mora.ts';
import {pixels,recolor} from './pixel-sheet.ts';

const flask=[
  '......kkkk......',
  '.....kyggck.....',
  '.....kBccbk.....',
  '....khWWMMmk....',
  '....khttttmk....',
  '.....khtNmk.....',
  '....kWhltTmk....',
  '...kWhLlllTmk...',
  '..kWhlAAAAaTmk..',
  '.khhLLlaaaaATmk.',
  '.kWLLlaaaaaATmk.',
  '.khlLaaaaaaATmk.',
  '.kmlaaaaaaaATmk.',
  '.kmTaaaaaaATTmk.',
  '..kmTTAAAATTmk..',
  '...kMmmTTmmMk...',
  '....kkkkkkkk....'
];
function bottle(swap:Record<string,string>,emblem:string[]){
  const rows=recolor(flask,swap);
  emblem.forEach((s,i)=>{rows[i+8]=rows[i+8].slice(0,5)+s+rows[i+8].slice(11);});
  return rows;
}

// The marks on the glass distinguish brews even without the liquid colour.
export const merchandise:Record<StockId,readonly string[]>={
  frog:bottle({a:'F',A:'f',T:'j',l:'L',L:'w'},['kjFFjk','kwkkwk','kFLLFk','jkkkkj','fkjjkf','FFffFF']),
  mad:bottle({a:'O',A:'C',T:'D',L:'w',l:'y'},['kwwyyk','OOkkOB','OOkkOC','OckkOC','OBkkCC','OCCCDD']),
  storm:bottle({a:'X',A:'Z',T:'i',L:'W'},['XXkwwX','XkwwXX','kyyyyX','XXkyXX','XkyXXX','XyXZZZ']),
  ghost:bottle({a:'U',A:'u',T:'v',L:'W',l:'Q'},['UkhhkU','khwwhk','hwkwkh','hhwwhh','hhMhhM','hMhMhM']),
  gold:bottle({a:'g',A:'c',T:'B',L:'w',l:'y'},['ggwwgg','gywwyg','wwwwww','gywwyg','ggwwgg','ggyycc']),
  soup:[
    '.......h...h......','....h...M...h.....','.....M.h...M......','....h...h.........',
    '..............kk..','..kkkkkkkkkkkghk..','.kcgYyyYOgFgghkkk.','kygOrrFgOeBggcccbk',
    'kbyygggggcccccbbbk','.kbbbbbbbbbbbbbbk.','.kyccBccBccBccBBk.','..kcBBccBBBBBBbk..',
    '...kBBbbbbbbbdk...','....kkBBbbbdkk....','.....kgccccck.....','.....kkkkkkkk.....'
  ],
  lens:[
    '....kkkkkk.......','..kkyyyyygkk.....','.kywggcccgygk....','.kwgtllaatkgk....',
    'kygtLWlaaTtcgk...','kyklWLlaTTTkgk...','kyklLlaTTTtkgk...','kgkallTTTttkgk...',
    'kgktaTTTtTokck...','.kgkTTttotkgk....','.kggkkkkkkggkk...','..kkgyyyyggkygk..',
    '....kkkkkkkkgcck.','...........kkBcck','............kkBBk','.............kygk',
    '..............kk.'
  ],
  pocket:[
    '....kk.....kk....','...kygkkkkkygk...','..kcgByyyyggBck..','..kBBckkkkccBbk..',
    '..kkbbBccBbbkkk..','.kygyyyyyyygggck.','kgcBBccBBccBBBbbk','kgcBbbbbbbbdbbbbk',
    'kcgcccckykcccBBbk','kbBgcccgwgcBBbbdk','kbBbBcckykcbbdbdk','kcbBbbkkkkbbdbbck',
    'kbcbbbbbbbbdbbcbk','.kbccBBbbbbbcbbk.','..kBBcccccccbbk..','...kkkkkkkkkkk...'
  ],
  quench:[
    '.......kk........','......kWLk.......','....kkhWllk......','...kWlLLlalk.....',
    '..khLllLlaTTk....','.kyghllaTaTgyk...','.kgygkaTTToeck...','.kalgykkokcgTk...',
    'klLlakygygkTTtk..','kLlalkywykTTTtk..','klaTkygygkkTtok..','.kTkgckTtkgkok...',
    '.kgykTattokygk...','..kkTTTtttokk....','....kkTttkk......','......kkk........'
  ],
  bellows:[
    '............kkk.....','...........kyygk....','.........kkggck.....','.......kkygcbk......',
    '.....kkygcbkBck.....','....kygcbkccBBk.....','...kggbkccBBbbk.....','..kygkccBBbbBBbk....',
    '.kgckcBBbbBBbbbk....','kghgkbkbbbBbbkkgykkk','kygggyyyyyyyyggggggk','kBBccggcccccBBbbccck',
    '.kkkbbbbbbbbkkkkkkk.','....kkkkkkkk........'
  ]
};

const lantern=[
  '....kgk....','...kbbbk...','..kgyyygk..','.kgggcgggk.',
  'kbbbbbbbbbk','.kgcywycgk.','.kgywwwygk.','.kgywwwygk.',
  '.kgcywycgk.','.kbbbbbbbk.','..kgyyygk..','...kkkkk...'
];

// A walkable strip below the display shelves. One canvas for the fittings,
// with separate pixel sprites for items, the visitor and the shopkeeper.
export function shopInterior(){
  const scene=document.createElement('canvas');
  scene.width=336;scene.height=140;
  scene.className='shop-interior';
  const ctx=scene.getContext('2d')!;
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  };
  const dark='#120b1d',shadow='#2c1425',brass='#ce7840',gold='#ffd579';
  function board(x:number,y:number,w:number){
    rect(x,y,w,8,dark);rect(x+1,y+1,w-2,5,'#613032');
    rect(x+1,y+1,w-2,1,'#ac5636');rect(x+2,y+2,w-4,1,'#833c2c');
    for(let n=5;n<w-10;n+=17)rect(x+n,y+3+n%2,7,1,'#45212a');
    for(const u of [x+3,x+w-6]){
      rect(u,y,4,8,dark);rect(u+1,y+1,2,5,brass);rect(u+1,y+2,1,1,gold);
    }
  }
  rect(0,0,336,140,dark);
  for(let y=0;y<130;y+=8)for(let x=y%16?-14:0;x<336;x+=28){
    rect(x,y,27,7,(x+y)%3?'#23152a':'#2a192f');rect(x+1,y,25,1,'#392038');
  }
  for(const x of [56,168,280]){
    for(let i=0;i<15;i++){
      rect(x-28-i,i+3,56+2*i,108-i,'#422338');
      rect(x-25-i,i+6,50+2*i,104-i,'#170e21');
    }
    for(const end of [-1,1]){
      const u=x+end*36;
      rect(u,3,3,58,dark);
      for(let y=3;y<59;y+=5){
        rect(u,y,3,3,'#87503c');rect(u+1,y+1,1,1,dark);rect(u,y,1,1,'#e39a51');
      }
    }
    board(x-43,60,86);
    rect(x-20,61,40,13,dark);rect(x-19,62,38,11,brass);rect(x-18,63,36,9,shadow);
    for(const i of [-16,15])rect(x+i,67,1,1,gold);
    for(let j=0;j<7;j++){
      rect(x-41+j,68+j,8,1,'#532932');rect(x+33-j,68+j,8,1,'#532932');
    }
    for(let j=0;j<7;j++){
      const left=x-39+11*j;
      rect(left,106,10,23,'#371d29');rect(left+1,108,1,20,'#572b2a');
    }
    board(x-42,102,84);
  }
  const lamp=pixels(lantern);
  for(const x of [0,112,224,336]){
    rect(x-7,0,14,132,dark);rect(x-5,0,10,130,'#582738');rect(x-4,0,2,130,'#803731');
    rect(x+2,0,2,130,'#3a1c2a');
    for(const y of [6,21,76,117])board(x-9,y,18);
    rect(x-1,0,2,37,dark);ctx.drawImage(lamp,x-5,36);
    const light=ctx.createRadialGradient(x,43,0,x,43,35);
    light.addColorStop(0,'#ffb73e91');light.addColorStop(.4,'#ff6d202d');light.addColorStop(1,'#ff691300');
    ctx.fillStyle=light;ctx.fillRect(x-35,8,70,70);
  }
  for(let i=0;i<3;i++){board(i*112,0,112);board(i*112,129,112);}
  rect(0,129,336,1,'#bc6841');rect(0,136,336,4,dark);
  return scene;
}
