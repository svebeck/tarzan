import * as T from 'three';
import {glow} from './art.ts';
import type {Character} from './emberdeep.ts';
import {recolor,spritePart} from './pixel-sheet.ts';
import {CAMERA_DISTANCE,CAMERA_LIFT,snapPixel} from './render-scale.ts';

type Rows=readonly string[];

// The shafts run across both palms. HUD silhouettes are angled for square slots.
export const liftedTools={
  shovel:[
    '...kkkkkk..................kkkkk.',
    '..kWhhhhMk................kgcccBk',
    '.kWhhMMMmk..............kkgBkkkBk',
    'kWhMMmmMMkkkkkkkkkkkkkkkggBk..kBk',
    'khMhhhhhMgyyyyyyyyyyyygggBk...kBk',
    'khMMMMMMmggggcccccccccBBcck...kBk',
    'kMmmmmmmBbbbbbbbbbbbbbbbkkBk..kBk',
    '.khMMmmmMkkkkkkkkkkkkkkkkkBBkkkBk',
    '..kMmmmmmk................kBBBBbk',
    '...kkkkkk..................kkkkk.'
  ],
  pickaxe:[
    '........................k........',
    '........................kkk......',
    '.........................kWkk....',
    '..........................kWhk...',
    '..........................kWMMk..',
    '..........................kWhMk..',
    '.........................kWWhMmk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkhhhMMkk',
    'kBggggyyyyyyyyyyyyygggggckMMMMMck',
    'kBcccccccccccccccccccccBBkmmmmMBk',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkMMhhMkk',
    '.........................kMWhMmk.',
    '..........................kWhMk..',
    '..........................khMk...',
    '.........................khMk....',
    '........................kMkk.....',
    '........................kk.......'
  ],
  drill:[
    '.......kkkkkkkkkk................',
    '..kkkkkQhhhhhhhWUk...............',
    '.kMMMMkUMMUMMUUuukkkk............',
    'kMhkkkkiiiiiiNNNikWhMkkk.........',
    'kMk..kQhhhhhgggUUkMhMMWhkkk......',
    'kMk..kQMMQQQgygUUkmmMWhMMWhkkk...',
    'kMkkkkiiiiiiBBBimkMWhMMmMhMMWhMkk',
    '.kMMMmUUUUUUUUUumkWhMMmMWhMMmmmk.',
    '..kkkkNNNNNNNNNimkhMMmMWhmmkkk...',
    '.....kmmMMMMmmmmmkMMmmmmkkk......',
    '......kkkkkkkkkkkkmmMkkk.........',
    '..................kkk............'
  ],
  grapple:[
    '........................kkkkkk...',
    '......................kkWWhhhMkk.',
    '.....................kWhMMmmmMMMk',
    '....................kWhMkk...kMMk',
    '....................kMMk......kmk',
    '......kkkkkk........kkk.......kMk',
    '..kkkkgyyygkkkkkkkkkkkkkkkkkkkhMk',
    '.khhhkgBBBgkhhhhhhWWhhhhhhhhhhMMk',
    'kMMMmkgygygkMMMMMMMMMMMMMMMMMmmk.',
    'kmmmmkBcccBkmmmmmmmmmmmmmmmmmkk..',
    '.kkkkkBBBBBkkkkkkkkkkkkkkkkkk....',
    '......kkkkk......................'
  ]
};

// Facing the viewer keeps both palms visible even when the pickup interrupts
// a roll, a ladder climb or a tool swing. Coordinates are pixels above the boots.
const heads={
  hearthkeeper:[
    '......kkkkkkkk......','....kkgywwyyggkk....','...kgyyygggggggck...',
    '..kgygyykkkkggccBk..','..kygggkhwwhkccCBk..','..kggcckwWWwkBBBBk..',
    '.kccBBBkhwwhkbbbbbk.','kgggggggkkkkggggggck','kBBccccccccccccccBBk',
    '.kkkbsppppppppsbkkk.','..kbsbbppppppbbsbk..','..kppkwppppppwkppk..',
    '.kCsskkpnnnnpkkssCk.','.kCDsssssppsssssDCk.',
    '..kCCOOYYssYYOOCCk..','..kCOOCCObbOCCOOCk..','...kCDCbDppDbCDCk...',
    '...kDCCCOOOOCCCDk...','....kDCCOOCOCCDk....','.....kbDCCCCDbk.....',
    '......kkDggDkk......','........kCCk........','.........kk.........'
  ],
  wayfarer:[
    '.......kkkkkk.......','.....kkLLAAGGkk.....','....kLLAAGGqqqok....',
    '...kLAAGqqkkkkqok...','..kLAAGqkkggggkkok..','..kAGGqkgyywwyggkk..',
    '.kAGGqkggccccccBBbk.','.kAGqkkbbbbbbbbbbkk.','.kGqkbbppppppppbbk..',
    '.kGqkbbsbbppppbbbk..','.kGqkpskwpppppwkpk..','.kGqkpskkppnnppkkk..',
    '..kqkbssppssssppbk..','..koqkbssssppssbk...','...kqokkbbwwbbkkk...',
    '..kerrrRkkkkkkRRrk..','..kRreeerrrrrrreRk..','...kRRrrreeerrRRk...',
    '....kkRRrrrrRRkk....','......kkkkkkkk......'
  ],
  tinkerer:[
    '.........kk...k.....','...k..kkkWhkkkWk....','..kWkkWWWWWWWWWhkk..',
    '..khWWWhWWWWhhWWWk..','.kkWWhWWWhhWWWhhMkk.','kWhhWhhMMssssMMhhWhk',
    '.khMMssppppppppMMhk.','..kbkkkkkppkkkkkbk..','.kkBgggggkkgggggBkk.',
    'kbbgyWllaggyWllagbbk','kMhgylllaggylllaghMk','.khgalllakkalllaghk.',
    '.khBgaaaBppBaaagBhk.','..kMbkkkpsspkkkbMk..','...khhspbwwbpshhk...',
    '...kkhssppppssMkk...','....kBbbssssbbBk....','.....kBrbbbbrBk.....',
    '......kkrrrrkk......','........kkkk........'
  ]
};
const suit=[
  '...kkkkkkkkkkkk...','..kwwpttttttpwwk..','.kwpptTaaaaaTppwk.',
  '.ksskTyTTTTyTkssk.','..kkkTaaaaaaTkkk..','...ktTTttttTTtk...',
  '...kttTaaaaTttk...','...kbBBgyygBBbk...','...kbbbgyygbbbk...',
  '...kTTTtkktTTTk...','...kTattkkttaTk...',
  '..kktttkkkktttkk..','.kccBBBk..kBBBcck.','kBBBbbbk..kbbbBBBk',
  'kggccBBk..kBBccggk','kkkkkkkk..kkkkkkkk'
];
const sleeve=[
  '...kkkkkk....','...kgyyygk...','...kBcccBk...','....kbbbbk...',
  '.....kpppsk..','.....kwppsk..','......kpppsk.','......kwppsk.',
  '.......kppsk.','.......kwppsk','.......kwppsk','.......knppsk',
  '.......kpppsk','.......kppssk','......kpppssk','......knppsk.',
  '.....kwppssk.','....kwpppsk..','...kkppsssk..','..kggksssk...',
  '.kgycgkbk....','kgyccBBk.....','kgcccBBk.....','kccBBBbk.....',
  'kBbbbbk......','kbbbk........','.kkk.........'
];
const mitt=[
  '.....kk..','..kkkygkk','.kyyyggck','kyggggcbk',
  'kgcBBBbk.','kBbbbbk..','.kkkkk...'
];
const glint=['...w...','...y...','..ywy..','wywWwyw','..ywy..','...y...','...w...'];
const colors:Record<Character,Record<string,string>>={
  hearthkeeper:{},
  wayfarer:{w:'L',p:'A',s:'G',T:'i',t:'N',a:'M',g:'c',c:'B',B:'b',b:'d'},
  tinkerer:{w:'h',p:'M',s:'i',T:'C',t:'R',a:'Y',B:'i',b:'N',c:'M'}
};

function sprite(rows:Rows,x=0,y=0,z=0){
  const width=Math.max(...rows.map(row=>row.length));
  const mesh=spritePart([rows,width,rows.length,width/2,rows.length]);
  mesh.position.set(x/22,y/22,z);
  return mesh;
}

function liftingHero(id:Character){
  const root=new T.Group();
  const head=sprite(heads[id],0,14,.06);
  root.add(sprite(recolor(suit,colors[id])),head);
  const arms=[-1,1].map(side=>{
    const upper=sprite(recolor(sleeve,colors[id]),side*10.5,12,.02);
    const hand=sprite(mitt,side*10.5,0,.09);
    upper.scale.x=hand.scale.x=side;
    root.add(upper,hand);
    return {upper,hand,side};
  });
  return {root,pose(raise:number){
    head.position.y=(13+Math.round(2*raise))/22;
    for(const {upper,hand,side} of arms){
      upper.scale.y=(16+12*raise)/sleeve.length;
      hand.position.set(side*(10.5-Math.round(3*raise))/22,(26+Math.round(12*raise))/22,.09);
    }
  }};
}

export function pickupPose(texture:T.Texture){
  const group=new T.Group(),light=new T.Group();
  group.visible=false;
  const heroes=new Map<Character,ReturnType<typeof liftingHero>>();
  const items=new Map<Rows,ReturnType<typeof sprite>>();
  const halo=glow(texture,0xffa32d,5,5,0,0,-.3,1);
  const core=glow(texture,0xfff3a4,2,2,0,0,-.25,1);
  const stars=Array.from({length:12},()=>sprite(glint));
  const rays=Array.from({length:12},(_,i)=>{
    const ray=new T.Mesh(new T.PlaneGeometry(.075,1).translate(0,.5,0),
      new T.MeshBasicMaterial({color:0xffe994,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    ray.rotation.z=i*Math.PI/6;
    return ray;
  });
  light.add(halo,core,...rays,...stars);
  group.add(light);
  function show(id:Character,rows:Rows,color:string,x:number,feet:number,tool:boolean){
    let hero=heroes.get(id);
    if(!hero){hero=liftingHero(id);heroes.set(id,hero);}
    let item=items.get(rows);
    if(!item){item=sprite(rows,0,0,.08);items.set(rows,item);}
    group.clear().add(light,hero.root,item);
    group.position.set(snapPixel(x),snapPixel(feet)+2*CAMERA_LIFT/CAMERA_DISTANCE,2);
    group.visible=true;
    halo.material.color.set(color).lerp(new T.Color(0xff9d25),.35);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return (t:number)=>{
      const rise=reduced ? 1 : T.MathUtils.smoothstep(t,0,.23);
      hero.pose(rise);
      const shine=T.MathUtils.smoothstep(t,0,.15)*(1-T.MathUtils.smoothstep(t,.72,1));
      item.scale.setScalar((tool ? 1 : 1.45)*(.7+.3*rise));
      item.position.y=(30+Math.round(12*rise)-(tool ? Math.floor(rows.length/2)-1 : 0))/22;
      light.position.y=item.position.y+rows.length*item.scale.y/44;
      halo.material.opacity=shine*1.25;
      core.material.opacity=shine;
      const angle=reduced ? 0 : .42*t;
      rays.forEach((ray,i)=>{
        ray.rotation.z=i*Math.PI/6+angle;
        ray.position.set(-Math.sin(ray.rotation.z)*.58,Math.cos(ray.rotation.z)*.58,-.2);
        ray.scale.y=(i%2 ? .54 : .97)*shine;
        ray.material.opacity=.52*shine;
      });
      stars.forEach((star,i)=>{
        const phase=reduced ? .5 : (i*.37+t*1.3)%1;
        const a=i*2.4+angle,r=.73+phase*(.62+.23*(i%3));
        star.position.set(Math.cos(a)*r,Math.sin(a)*r,-.15);
        star.scale.setScalar(shine*Math.sin(phase*Math.PI)*(i%2 ? .77 : 1.15));
      });
    };
  }
  return {group,show,light};
}
