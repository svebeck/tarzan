import * as T from 'three';
import {recolor,spritePart,type SpritePart} from './pixel-sheet.ts';

const wizard=[
  '...........kkkkk..................',
  '.......kkkkUUQQUkkk...............',
  '.....kkUUQQQUUUUUUukk.............',
  '....kUQQQQUUuuuUQuuuukk...........',
  '...kUQUuuuuuuUUQUuuuUUk...........',
  '..kUQUuukkdduUUUuudduukk..........',
  '.kUQUukkkukduUuuddduukgkk.........',
  '.kUUuk...kkduuddduukgyUygk........',
  '.kuuk.....kdudduukgggUwUyk........',
  '.kuukk...kddddukgcykgUQQUgk.......',
  '..kuuk..kduukggyygBkgUQUugk.......',
  '...kk..kdukgcyygcBuukgUugkuk......',
  '......kukkgygcBBkUQUUkggkUUukkk...',
  '......kkggcBkkUUQQUUUUkUUQQQUUukk.',
  '.....kggBkkUUQUUUUggggggUUUgggggk.',
  '...kkBBkuuUUUggggyggkkkkgyggkkkkgk',
  '..kuuuUUgggggygkkkkkkkkkkggkk..kk.',
  '.kUUgggyyygkkkkkkkekkkkkkkkrk.....',
  'kgggggkkkkkkkkMkkkrerkkkkkerk.....',
  'kkkkkkkddkkkMMhkkkkrrekkeRkk......',
  '........kkMhhwkkMMkkkkkpskk.......',
  '......kkMhhwkkkMhwMkkkpnpsk.......',
  '.......kkMMkkMkhwMkkkspppnsk......',
  '.........kkMMhkMhkMhwwhhMBBsk.....',
  '...........kkMhkMkwhhMwwwMkBk.....',
  '............kMkkMhwMkkMhhwMkk.....',
  '............kkkMhwkkMhwMkhhk......',
  '..............kMhkkMwhhMkkMk......',
  '...............kkkMkhwwhMkk.......',
  '.................kkMkhwhMk........',
  '..................kMkhwhk.........',
  '..................kkkhhMk.........',
  '...................kMhMk..........',
  '...................kkMk...........',
  '....................kk............'
];

const robe=[
  '.....kkkkkkk......kkkkkkk.........',
  '..kkkyyyygggkk..kkgggyyyykk.......',
  '.kgygguUUUudkkkkkduuUUuugygk......',
  '..kgggkkuuuuddkdduuuukkggkk.......',
  '...kuggykkuddkkdduukkygguk........',
  '..kuuuuugykkdkkdkkgyguuuuk........',
  '..kUUuuudggykgygkyggduUUUuk.......',
  '..kduUuuuugkgyUygkgduuuuuuk.......',
  '..kgggkduukgUwUQgkuuudkkggk.......',
  '...kUgggkdukgUQUgkudkkggukk.......',
  '...kUUuuggukgyUgkudggguuuukk...kk.',
  '...kuUuuudgkuggukdguuUukgyk.kkkmMk',
  '....kuuuudkgukkgkduuuukgykkkmMMmmk',
  '....kduUudkgukkgkduudukgykmmMmmMmk',
  '....kduuukkgukkggkuuudkgkkmdmMmmk.',
  '....kbbgggggyyyyygggggggkkddmmkk..',
  '....kBgygygkyUQUygBBgckggkddkk....',
  '....kBBcgBgkyQwUygBcgBkgykkk......',
  '....kkbbbbbkyUQUygbbbbkgyk........',
  '....kudduukggyyyggkuudkgyk........',
  '....kuuuudkgukkkugkuuddkggk.......',
  '...kUUuuggygukddugyggudkkggk......',
  '...kUuudkgygukddugygkudk.kk.......',
  '...kuuudduggukddugguuddk..........',
  '..kUuuuduuggukkdugguuddkk.........',
  '..kUuuddkkggukdduggkkuddk.........',
  '..kuuddkggygukddugyggkudk.........',
  '.kUuudkgykggukdduggkygkudk........',
  '.kUuudkgguggukddugguggkudk........',
  '.kuuudduugygukduugyguuuduk........',
  '.kuudddkgyggukduuggygkduukk.......',
  'kuuudkkgyggukdduukggygkduuk.......',
  'kUuukgykkgyukdduukgykkgykuuk......',
  'kuukgygkgygukduUukgygkgygkukk.....',
  'kukgygggygukdduUudkgygggygkuk.....',
  'kggyygyygukdduUUuddkgyygyyggk.....',
  '.kkkkggggkkddduudddkkggggkkk......',
  '.....kkkk..kkkkkkkk..kkkk.........'
];

const cape=[
  '...........................kkkk',
  '........................kkkuUUk',
  '....................kkkkuUQUuuk',
  '..................kkUUUQUUuuurk',
  '..................kUUuUUuuddRrk',
  '...................kUUUuudduRrk',
  '..................kuuUUuddurRrk',
  '.................kuuUUudduRrRrk',
  '................kuuUUuddurRrrRk',
  '...............kuuUUuddduRrRrRk',
  '.............kkUuUUuddduRrrRrRk',
  '..........kkkUUUUUuddduRrrRrrRk',
  '......kkkkuUUUQuuudddurrrRrrRrk',
  '....kkUuUUUQQuuuddduRrrRRrrRRk.',
  '...kUuUQQQuuuudddduRrrRRrrrRrk.',
  '..kuUUUUuuuuddduuRrrRRRrrrRrrk.',
  '.kUuuuuuudddddduRrrrRRrrrRrrRk.',
  '.kuddddddddddduRrrRRRrrrRrrRrk.',
  '.kddkkkddduuuuurrRRRrrrRRrrRrk.',
  '..kk..kkduuUUurrrRRrrrRrrrRRk..',
  '......kuuUUurrrRRRrrrRRrrrRrk..',
  '....kkUUUuurrRRRrrrRRRrrrRRrk..',
  '..kkUUUuurrRRRrrrRRRrrrrRrrRk..',
  '.kuuUuurrRRRrrrRRRRrrrRRrrRrk..',
  'kuUuudrrRRrrrRRRRrrrRRRrrRkRk..',
  'kuuddrRRrrrRRRRrrrRRRkrrRk.k...',
  'kuddrRRrrrRRRrrrRRRk.krRk......',
  'kdkkRrrrRRRRrrrRRk...kRk.......',
  'kk.krrRRkkRrrRRkk....kk........',
  '..krRRkk.krrRkk................',
  '..kRkk...krRk..................',
  '..kk....kRk....................',
  '........kk.....................'
];

const gem=[
  '........k........',
  '.......kQk.......',
  '......kQwQk......',
  '..k..kUQwQUk..k..',
  '.kykkUQQwQQUkkyk.',
  'kgykkUQQQQUUkkggk',
  'kgykkUUQQUUukkgyk',
  'kcgk.kUUQUuk.kgyk',
  '.kggkkkUUukkkggk.',
  '..kcggkkUkkgggk..',
  '...kkgygkgygkk...',
  '....kkgyyygkk....',
  '......kyUyk......',
  '.....kgUQUgk.....',
  '......kyUyk......',
  '......kggk.......',
  '.......kgk.......',
  '.......kk........'
];

const staff=[
  '..kggk',
  '..kyck',
  '.kgybk',
  '.kgbbk',
  '.kBcbk',
  '.kcBbk',
  '.kBbbk',
  '.kbbBk',
  '.kbBck',
  '.kBcbk',
  '.kcBbk',
  '.kBbbk',
  '.kbbBk',
  '.kbBck',
  '.kBcbk',
  '.kcBbk',
  '.kBbbk',
  '.kbbBk',
  '.kbBck',
  '.kBcbk',
  '.kcBbk',
  '.kBbbk',
  '.kbbBk',
  '.kbBck',
  '.kBcbk',
  '.kcBbk',
  '.kBbbk',
  '.kbbBk',
  '.kbBck',
  '.kBcbk',
  '.kcBbk',
  '.kBbbk',
  '.kbbBk',
  '.kbBck',
  '.kBcbk',
  '.kcBbk',
  '.kbbbk',
  'kggggk',
  'kgyygk',
  '.kuUk.',
  '.kggk.',
  '..kk..'
];

const head=[
  '.........kk..kk.......',
  '.....kkkkddkkdkkk.....',
  '...kkddvvddddvvddkk...',
  '....kkddddvvddddvvk...',
  '..kkddvvvddvvkkkkvkk..',
  '.kddvkkkkvvkkFffFkkk..',
  '..kvvkFFfkkfFFFfFFfk..',
  '.kkdvkffFffjkkkffFffk.',
  'kdvvvkjjjjfkvgwkkkkk..',
  '.kvvdvkfjkfkkyygkFpk..',
  'kvvkkvkffjfjjkkkjfpsk.',
  'kvkvkykkfjjjffjkphppsk',
  '.kkkgkgkfjffkkwkkkBBkk',
  '..kkgygkjffkkpwkfkfkwk',
  '...kkgkkjffkpnwkkkwpwk',
  '....kkkjjfkkppkkkggpnk',
  '......kkjfffFFFFfffkk.',
  '........kkjjffjjjffFk.',
  '..........kkkjjfffjk..',
  '.............kkkkkk...'
];

const vest=[
  '.......kkk........kkk.......',
  '...kkkkpcpkkk..kkkpppkkk....',
  '..kppnnnppBbkkkkbBppnnppkk..',
  '.kpnwnnppsppbvvbbpnnnwwnpk..',
  'knwnnpmnnpsnpBBBpsnnnnppppk.',
  '.kpppnppnnpppsBBpppppnnpppk.',
  'kpppkkpppnkkppkbkpkppkkpkkpk',
  'kpkffkfkpkkpkBbbBkpkffkkjkk.',
  '.kkjjjfkkbbkBcBBbkkfffjjjk..',
  '..kjjjfkBbbBBBBbbkbkkjjjk...',
  '..kbbkkBBbBcBbbgygBbbkkbk...',
  '..kbBBBBbbBBbbbkBBbBbBBbk...',
  '..kBBbbbbbBbbbcgggBbbbbbk...',
  '..kkvvvbbbvvvvvkvvvvvvvkk...',
  '..kBbMbBBbbbkMhhhhhMbbMkk...',
  '..kbkmbbbbbbkMkvvvhMbbbbk...',
  '..kkvvvvvvvvkMhwMMMMvvvkk...',
  '..kBBbkgyBBbbkkkkkkbBbBBbk..',
  '.kBcBBkggBbbkBBBbBkbcBBbbk..',
  '.kBBbkggBBbkBBbBbkbbBBBbk...',
  '.kbBkgkBbbbkBBbbBkkbBBbkk...',
  '..kkk.kbbkkkbBbbk..kbbk.....',
  '......kbk...kkbk...kkk......',
  '......kk......k.............'
];

const arm=[
  '...kkkkk...',
  '..kMhhhMk..',
  '.kMhMmmMMk.',
  'kMhmMhmhmMk',
  'kmmggggmmmk',
  'kggffffgggk',
  '.kfFFffjjk.',
  '..kfffjjk..',
  '.kFFfFfjk..',
  '.kFfjffjk..',
  '.kffjfjjk..',
  '..kfjbbbk..',
  '..kbbhbbbk.',
  '..kMbBBffk.',
  '..kbfffFffk',
  '...kfFjfjfk',
  '...kkfjfjk.',
  '.....kkkk..'
];

const boot=[
  '.kkkkkk...',
  'kmmddmdk..',
  'kmdddmdk..',
  'kddgdddk..',
  '.kgggddk..',
  '.kdgddk...',
  'kdddvvk...',
  'kbbBBbk...',
  'kBcgggk...',
  'kbkgkgk...',
  'kbbgggkk..',
  'kBbBBccBk.',
  'kbbBBBBbbk',
  'kddddddddk',
  'kkkkkkkkkk'
];

const club=[
  '.......kk......',
  '....kkkppkk....',
  '..kkBccggBBkk..',
  '..khkcgBcckhk..',
  '..kmkBcBcgkMk..',
  '..kbbBcBcBbbk..',
  '.kkMhhMMMMMMkk.',
  'khhMhwMmmhmMhhk',
  '.kmmMMmmmmMmmk.',
  '..kkbbccBbbkk..',
  '...kBBcgBBbk...',
  '..kkbBcBbbkk...',
  '.khmMhhMMmmhk..',
  '..kkmmmmmMkk...',
  '....kBcBbbk....',
  '....kbccBbk....',
  '.....kBcBk.....',
  '.....kbcbk.....',
  '.....kBBbk.....',
  '.....kmmmk.....',
  '.....khMMk.....',
  '.....kBBbk.....',
  '.....kbBbk.....',
  '.....kbbBk.....',
  '.....kbBbk.....',
  '.....kBBbk.....',
  '.....kBbbk.....',
  '.....kbbBk.....',
  '.....kbBbk.....',
  '....kMMMMmk....',
  '....kmhhMmk....',
  '.....kkkkk.....'
];

// Keep both layers on the same grid so the brim meets the eyes until
// the gust lifts the hat off during the Sphinx encounter.
function wizardLayer(hat:boolean) {
  const edge=[34,18,11,7];
  return wizard.map((row,y)=>{
    const end=y<16?row.length:edge[y-16]??0;
    return hat?row.slice(0,end):'.'.repeat(end)+row.slice(end);
  });
}

const ice={J:'N',j:'t',f:'a',F:'l',v:'N'};
const fur={s:'h',c:'M',g:'h',y:'W',B:'i',b:'N',v:'N',p:'h',n:'W'};
const parts={
  hat:[wizard,34,34,19,21],
  looseHat:[wizardLayer(true),34,34,19,21],
  bare:[wizardLayer(false),34,34,19,21],
  robe:[robe,33,38,15,38],
  cape:[cape,32,34,29,3],
  gem:[gem,17,19,8.5,7],
  staff:[staff,6,42,3,17],
  raidHead:[head,18,17,8,10],
  raidVest:[vest,19,18,9.5,9],
  raidArm:[arm,8,15,4,3.5],
  raidBoot:[boot,10,15,4,2.7],
  raidClub:[club,11,24,5.5,19],
  head:[head,22,20,10,11],
  vest:[vest,28,24,14,12],
  arm:[arm,11,18,5.5,5],
  boot:[boot,12,16,5,3],
  club:[club,15,32,7.5,26],
  iceHead:[recolor(head,ice),22,20,10,11],
  iceVest:[recolor(vest,fur),28,24,14,12],
  iceArm:[recolor(arm,ice),11,18,5.5,5],
  iceClub:[club,15,32,7.5,26]
} as const satisfies Record<string,SpritePart>;

export function raiderPart(parent:T.Group,name:keyof typeof parts,x:number,y:number,z:number){
  const mesh=spritePart(parts[name]);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

export function raidTroll(index:number){
  const group=new T.Group(),head=new T.Group();
  head.position.set(.13,1.22,.13);
  group.add(head);
  raiderPart(head,'raidHead',0,0,0);
  const vest=raiderPart(group,'raidVest',-.04,.75,.03);
  vest.material.color.setHex([0xffffff,0xdfd5ff,0xffca8a][index]);
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const arm=new T.Group(),leg=new T.Group();
    arm.position.set(-side*.28,.95,side*.18);
    leg.position.set(side*.19,.56,side*.02);
    raiderPart(arm,'raidArm',0,0,0);
    raiderPart(leg,'raidBoot',0,0,0);
    group.add(arm,leg);
    arms.push(arm);legs.push(leg);
  }
  if(index===2)raiderPart(arms[1],'raidClub',0,-.43,-.02).rotation.z=1.04;
  return {group,head,arms,legs,knees:[]};
}
