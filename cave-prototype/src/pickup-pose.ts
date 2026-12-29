import * as T from 'three';
import {glow} from './art.ts';
import type {Character} from './emberdeep.ts';
import type {Equipment,AmmoType} from './upgrades.ts';
import {recolor,spritePart} from './pixel-sheet.ts';
import {airTank,baseArmour,furCollar,heatColors,radColors,type HeroArmour} from './hero-armour.ts';
import {CAMERA_DISTANCE,CAMERA_LIFT,snapPixel} from './render-scale.ts';

type Rows=readonly string[];

// Tools are drawn along the shaft, then turned upright around the grip.
const liftedTools={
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

// Grip pivots measured from the top left of each tool sprite.
const grips:Record<Exclude<Equipment,AmmoType>,[number,number]>={
  shovel:[24,5],pickaxe:[9,9],drill:[4,6],grapple:[9,8]
};

// The hero turns toward the viewer. Coordinates are pixels above the boots.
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
const platedBoots=[
  '..kXhhZk..kZhhXk..','..kXgyZk..kZygXk..',
  '.kkZZZik..kiZZZkk.','.kXWhhXk..kXhhWXk.',
  'kXZZZZik..kiZZZZXk','kkkkkkkk..kkkkkkkk'
];
const goggles=[
  '..kkkkkk..kkkkkk..','.kywwyyykkyyywwyk.',
  'kyWlllaayygalllWyk','kglllaaagggaaallgk',
  'kgaaaTTgkkgTTaaagk','.kgggggk..kgggggk.','..kkkkk....kkkkk..'
];
const breather=['..kkkk..','.kMhhMk.','kMkaakMk','kmkTTkmk','.kmggmk.','..kkkk..'];
const hip=[
  '.....kkkkk','...kkgyyyk','..kgyggcck','.kggcccBBk','kccBBbbbk.',
  'kBBbbkkk..','kssppsk...','kwppssk...','.kpskkk...',
  '.kkkgygkk.','..kgyggck.','..kgcccBk.','...kBBBbk.','....kkkk..'
];
const upper=[
  '......kkk..','.....kppsk.','....kwppsk.','...kwppssk.','..kppsssk..',
  '.kkkpssk...','kgyykkk....','kyggcBk....','kgccBBk....','kBBbbk.....','.kkkk......'
];
const forearm=[
  '.kkkkkk.','kgyyyggk','kccBBbbk','.kbbbbk.','.kwppsk.','.kwppsk.',
  '.knppsk.','.kppssk.','.kpsssk.','..kssk..','...kk...'
];
const grip=[
  '..kkkkk..','.kygyggk.','kygcgcgck','kgcccccBk','kBbyyygbk','.kBccBBk.','..kkkkk..'
];
const palm=[
  '......kkk','kk..kkgyk','kykkgygck','kgyyggck.','.kgccBk..','..kBBbk..','...kkk...'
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

function liftingHero(id:Character,{heat,radiation}:HeroArmour){
  const root=new T.Group();
  const head=sprite(heads[id],0,14,.06);
  const dye=radiation ? radColors : heat ? heatColors : colors[id];
  const free=sprite(recolor(hip,dye),-9,5,.03);
  const shoulder=sprite(recolor(upper,dye),11.5,10,.02);
  const arm=sprite(recolor(forearm,dye),14,19,.03);
  const collar=sprite(furCollar,0,10,.04);
  const tank=sprite(airTank,-11,7,-.01),boots=sprite(platedBoots,0,0,.01);
  const eye=id==='hearthkeeper' ? 11 : 9;
  const mask=sprite(goggles,0,eye-3,.01),mouth=sprite(breather,0,eye-8,.015);
  head.add(mask,mouth);
  const fist=sprite(grip,14,0,.09),hand=sprite(palm,14,0,.09);
  root.add(sprite(recolor(suit,dye)),free,shoulder,arm,collar,head,fist,hand,tank,boots);
  return {root,wear(gear:HeroArmour){
    collar.visible=gear.mantle!=='none';
    tank.visible=gear.tank;
    boots.visible=gear.boots;
    mask.visible=gear.face==='mask';
    mouth.visible=gear.face!=='dry';
  },pose(raise:number,tool:boolean){
    // Pivot around the elbow and keep the prize attached to the wrist.
    const angle=-1.24*(1-raise);
    arm.rotation.z=angle;
    const x=14-Math.round(10*Math.sin(angle)),y=19+Math.round(10*Math.cos(angle));
    fist.visible=tool;
    hand.visible=!tool;
    fist.position.set(x/22,y/22,.09);
    hand.position.copy(fist.position);
    head.position.y=(12+Math.round(2*raise))/22;
    return {x,y:y+4};
  }};
}

export function pickupPose(texture:T.Texture){
  const group=new T.Group(),light=new T.Group();
  group.visible=false;
  const heroes=new Map<string,ReturnType<typeof liftingHero>>();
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
  function show(id:Character,prize:Rows|Exclude<Equipment,AmmoType>,color:string,x:number,feet:number,gear=baseArmour,chest?:{x:number;y:number}){
    const tool=typeof prize==='string' ? prize : undefined;
    const rows=typeof prize==='string' ? liftedTools[prize] : prize;
    const key=gear.radiation ? id+'-rad' : gear.heat ? id+'-thermo' : id;
    let hero=heroes.get(key);
    if(!hero){hero=liftingHero(id,gear);heroes.set(key,hero);}
    hero.wear(gear);
    let item=items.get(rows);
    if(!item){
      item=tool ? spritePart([rows,rows[0].length,rows.length,...grips[tool]]) : sprite(rows);
      items.set(rows,item);
    }
    group.clear().add(light,hero.root,item);
    group.position.set(snapPixel(x),snapPixel(feet)+2*CAMERA_LIFT/CAMERA_DISTANCE,2);
    group.visible=true;
    halo.material.color.set(color).lerp(new T.Color(0xff9d25),.35);
    return (t:number)=>{
      const rise=T.MathUtils.smoothstep(t,0,.23);
      const wrist=hero.pose(rise,!!tool);
      const shine=T.MathUtils.smoothstep(t,0,.15)*(1-T.MathUtils.smoothstep(t,.72,1));
      if(tool){
        item.rotation.z=(tool==='shovel' ? -1 : 1)*Math.PI/2-.65*(1-rise);
        item.position.set(wrist.x/22,wrist.y/22,.08);
        light.position.set((wrist.x+8*(1-rise))/22,(wrist.y+12)/22,0);
      }else{
        item.scale.setScalar(1.45*(.7+.3*rise));
        item.position.set(wrist.x/22,(wrist.y+3)/22,.08);
        light.position.set(item.position.x,item.position.y+rows.length*item.scale.y/44,0);
      }
      if(chest && t<.32){
        const progress=T.MathUtils.smoothstep(t,0,.32);
        const dx=(chest.x-x-item.position.x)*(1-progress);
        const dy=(chest.y-feet-item.position.y)*(1-progress)+.45*Math.sin(Math.PI*progress);
        item.position.x+=dx;item.position.y+=dy;
        light.position.x+=dx;light.position.y+=dy;
      }
      // Only the crown is held past the usual lift. Keep a soft light on
      // the prize while the three cuts wake up under the player's feet.
      const hold=T.MathUtils.smoothstep(t,.8,1.3);
      halo.material.opacity=shine*1.25+hold*(.38+.12*Math.sin(t*5));
      core.material.opacity=shine;
      const angle=.42*t;
      rays.forEach((ray,i)=>{
        ray.rotation.z=i*Math.PI/6+angle;
        ray.position.set(-Math.sin(ray.rotation.z)*.58,Math.cos(ray.rotation.z)*.58,-.2);
        ray.scale.y=(i%2 ? .54 : .97)*shine;
        ray.material.opacity=.52*shine;
      });
      stars.forEach((star,i)=>{
        const phase=(i*.37+t*1.3)%1;
        const a=i*2.4+angle,r=.73+phase*(.62+.23*(i%3));
        star.position.set(Math.cos(a)*r,Math.sin(a)*r,-.15);
        star.scale.setScalar(shine*Math.sin(phase*Math.PI)*(i%2 ? .77 : 1.15));
      });
    };
  }
  return {group,show,light};
}
