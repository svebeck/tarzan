import type {Encounter} from './exploration.ts';

// Socket order is shared by the vault, field journal and collection effects.
// A guardian's permanent victory is the receipt for its seal. The ordinary
// gear pickup stays on its pedestal even if the player leaves immediately.
export const seals=[
  {id:'bear',name:'Bear',region:'Forest',route:'Roll east from camp. Ride the canopy cable, then spin jump to the lair.',ink:'p',
    rows:['..w...w..','.ppp.ppp.','.ppp.ppp.','p.p...p.p','p..ppp..p','..ppppp..','.ppppppp.','.ppp.ppp.','..p...p..']},
  {id:'webSpider',name:'Spider',region:'Caves',route:'Below the pickaxe, break the hatch on the webbed ladder.',ink:'Q',
    rows:['Q.......Q','.Q.QQQ.Q.','..QQwQQ..','QQ.QQQ.QQ','..QQQQQ..','QQ.QQQ.QQ','..Q.Q.Q..','.Q.....Q.','Q.......Q']},
  {id:'captain',name:'Anchor',region:'Beach',route:'Spin jump onto the western shore. Dive under camp for Gravity Boots.',ink:'l',
    rows:['...www...','...l.l...','....l....','..lllll..','....l....','l...l...l','ll..l..ll','.lllllll.','...lll...']},
  {id:'pharaoh',name:'Sun',region:'Desert',route:'Below the oasis, cross the causeway. Descend the ladders into the Bottomless Shaft.',ink:'y',
    rows:['....y....','.y..y..y.','...yyy...','..ywwyy..','yyyyyyyyy','..yyyyy..','...yyy...','.y..y..y.','....y....']},
  {id:'serpent',name:'Serpent',region:'Jungle',route:'Below the jungle camp, roll east to find the stone Viper’s heart.',ink:'L',
    rows:['...LLLLL.','..LLLw.LL','..LL..LL.','..LL.....','...LLLL..','......LL.','.LL...LL.','..LLLLL..','.........']},
  {id:'yeti',name:'Frost',region:'Peaks',route:'Beyond Mirror Lake, grapple up the beams and spin jump between ice shelves.',ink:'h',
    rows:['....h....','.h.hhh.h.','..h.h.h..','.h.hwh.h.','hhhwwwhhh','.h.hwh.h.','..h.h.h..','.h.hhh.h.','....h....']}
] as const satisfies readonly {id:Encounter['id'];name:string;region:string;route:string;ink:string;rows:readonly string[]}[];
export type SealId=typeof seals[number]['id'];
export const sealFlightTime=.32;
