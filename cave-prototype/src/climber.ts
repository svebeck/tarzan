import * as T from 'three';
import {airTank,furCollar,gravityHeel,type HeroArmour} from './hero-armour.ts';

// Rear silhouettes use the miner's regular palette at 22 pixels per tile.
const backs={
  hearthkeeper:{
    head:[
      '.......kkkkkk.......',
      '.....kkyyyyyykk.....',
      '....kywwyggygggk....',
      '...kywwggccggggck...',
      '..kyyygggccgggggck..',
      '..kyggggcBBcgggcck..',
      '..kgggccBBBBcccBBk..',
      '.kBBBBBbbkkbbBBBBBk.',
      'kyyyyyyyggggggggggck',
      'kBBBccccccccccccBBbk',
      '.kkkbbbbbbbbbbbbkkk.',
      '...kbBCbbDBBbCbbk...',
      '....kBCDDbCCDBbk....',
      '....kbbbDbbDbDbk....',
      '.....kkbbbbbbkk.....'
    ],
    pack:[
      '.kkrrrrrrRRkk.', 'kaakRRRRRRkaak', 'kTkkkkkkkkkkTk',
      'ktkgyccccccktk', 'ktkcBBBBBBcktk', 'ktkbBBggBBbktk',
      'ktkbbbgybbbkTk', 'kTkcBBbbBBckTk', 'kTkcBBBBBBbktk',
      'ktkbbbbbbbbktk', '.kkkkkkkkkkkk.'
    ],
    arm:'p',cuff:'B',pants:'T',shade:'t',heel:'B'
  },
  wayfarer:{
    head:[
      '........kkkkk.......',
      '......kkLLLLAkk.....',
      '....kkLLAAAGGGAk....',
      '...kLLAAGGGGGGGGk...',
      '..kLAAGGGGGqGGGGAk..',
      '.kLAGGGGGqqqGGGGGqk.',
      '.kAGGGGqqqGGGGGqqok.',
      'kAGGGqqqGGGGGqqqoook',
      'kGGqqqGGGGGqqqooqook',
      '.kqqGGGGGqqqooqqook.',
      '..kqGGGqqqoooqqook..',
      '...kqqqqooooqqook...',
      '....kkooooqqookk....',
      '......kkkkkkkk......'
    ],
    pack:[
      '.kkreeerrrrkk.', 'kArreerrrrRRRk', 'kGARRRRRRRRqGk',
      'kGAGGGGqqqqqGk', 'kqAGGGqqqqooqk', 'kqGGqqqqooooqk',
      'kAqqqqooqqooqk', 'kGqqooqqqoooqk', 'kqooqqqoooooqk',
      'kGqqqoooooqqok', '.kkkqqooqqokk.', '....kkkkkkk...'
    ],
    arm:'A',cuff:'c',pants:'i',shade:'N',heel:'B'
  },
  tinkerer:{
    head:[
      '......kk....kk......',
      '...kkkWWkkkkWhkk..k.',
      '.kkWWWWhWWWWWWWhkkWk',
      '..khWWWWWWWhWWWWWhk.',
      '.kkWWWhWWWhWWWhhWk..',
      'khWWhhWWWhhhhWWWhhk.',
      '.kWhhMhhhMMhhhMMhk..',
      '..kMMkkkggggkkkMkk..',
      '.kbbbBcckggkBccBbbk.',
      '.kBBbbbbkyykbbbbBBk.',
      '..kkhMMhkkkkhhMMkk..',
      '..khWWWhMhhMWhhMhk..',
      '...kWhhMhhWhMhhMk...',
      '....khMkMhMhMkMk....',
      '.....kk.kkMkk.k.....',
      '..........k.........'
    ],
    pack:[
      '..kkceeecckk..','kBcBrrrrrrBcBk','kckggyyyyggkck',
      'kBkcBBBBBBckBk','kBkbkallakbkBk','kckbkLWLLkbkck',
      'kBkBkalLakBkBk','kBkbbkkkkbbkBk','kckcgyggygckck',
      'kBkbBBBBBBbkBk','.kkkkkkkkkkkk.'
    ],
    arm:'c',cuff:'i',pants:'O',shade:'D',heel:'M'
  }
} as const;

const jet=[
  '.kkk...kkk.', 'kMMhk.kMMhk','kattkkkattk','klGTkMklGTk',
  'klGTkmklGTk','klGTkmklGTk','kaGTkkkaGTk','kBBck.kBBck',
  'kgggk.kgggk','.kkk...kkk.'
];

const pixelsPerTile=22;
const size=40;

// A half-tile between rungs, two rungs per stride. In the support half
// of each stride the hand/boot stays still in world space.
export function rungLift(phase:number) {
  const t=phase/pixelsPerTile;
  return Math.round(pixelsPerTile*(T.MathUtils.smoothstep(t,0,.5)-t));
}

function climbSheet(id:keyof typeof backs,pixels:(rows:string[])=>HTMLCanvasElement,{heat,mantle,boots,tank}:HeroArmour) {
  const outfit=backs[id];
  const canvas=document.createElement('canvas');
  canvas.width=size*pixelsPerTile;
  canvas.height=size*2;
  const ctx=canvas.getContext('2d')!;
  for(let phase=0;phase<pixelsPerTile;phase++) {
    const rows=Array.from({length:size},()=>Array<string>(size).fill('.'));
    function dot(x:number,y:number,color:string) {
      rows[size/2-1-y][size/2+x]=color;
    }
    function stamp(pattern:readonly string[],left:number,top:number) {
      pattern.forEach((row,i)=>{
        for(let j=0;j<row.length;j++) if(row[j]!=='.') dot(left+j,top-i,row[j]);
      });
    }
    function joint(x:number,y:number,u:number,v:number,light:string,shade:string) {
      const steps=Math.max(Math.abs(x-u),Math.abs(y-v),1);
      for(let i=0;i<=steps;i++) {
        const a=Math.round(x+(u-x)*i/steps),b=Math.round(y+(v-y)*i/steps);
        for(let j=-2;j<=2;j++) {
          dot(a+j,b-2,'k');dot(a+j,b+2,'k');
          dot(a-2,b+j,'k');dot(a+2,b+j,'k');
        }
      }
      for(let i=0;i<=steps;i++) {
        const a=Math.round(x+(u-x)*i/steps),b=Math.round(y+(v-y)*i/steps);
        for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++) dot(a+j,b+k,j<0 || k>0 ? light : shade);
      }
    }
    const angle=phase*2*Math.PI/pixelsPerTile;
    const sway=Math.round(Math.sin(angle));
    for(const side of [-1,1]) {
      const high=rungLift((phase+(side===1 ? pixelsPerTile/2 : 0))%pixelsPerTile);
      const hand=6+rungLift((phase+(side===1 ? 0 : pixelsPerTile/2))%pixelsPerTile);
      const foot=-16+high;
      const elbow=side*(11-Math.floor((hand-6)/5));
      joint(5*side+sway,2,elbow,hand-6,heat?'r':outfit.arm,heat?'R':outfit.shade);
      joint(elbow,hand-6,9*side,hand,heat?'e':outfit.arm,heat?'g':outfit.cuff);
      stamp(['.kkkk.','kgggck','kBBBbk','kbbbbk','.kkkk.'],side*9-3,hand+2);
      const knee=side*(4+Math.floor(high/4));
      const pants=heat?'r':outfit.pants,shade=heat?'R':outfit.shade;
      joint(3*side+sway,-5,knee,foot+5,pants,shade);
      joint(knee,foot+5,4*side,foot+2,pants,shade);
      const h=heat?'g':outfit.heel;
      if(boots)stamp(gravityHeel,side*4-3,foot+4);
      else stamp(['.kkkk.',`k${h}${h}${h}${h}k`,'kbbbbk','kmmvmk','kkkkkk'],side*4-3,foot+3);
    }
    stamp(outfit.pack,sway-7,5);
    if(heat)stamp(['kggggggggggggk','kBRRRRRRRRRRBk','kRrkgggggkrrRk','kRrkalllakrrRk','kRrkTTTTTkrrRk','kbRkkkkkkkRRbk','kbbbbbbbbbbbbk','kggggggggggggk'],sway-7,2);
    if(mantle!=='none')stamp(furCollar,sway-11,6);
    stamp(outfit.head,sway-10,18);
    if(id==='wayfarer') {
      for(let j=0;j<10;j++) {
        const x=sway-5-Math.floor(j*.35)+Math.round(Math.sin(angle+j*.4));
        stamp(['kRrrk'],x,4-j);
      }
    }
    if(tank)stamp(airTank,sway-4,7);
    ctx.drawImage(pixels(rows.map(row=>row.join(''))),phase*size,0);
    if(!tank)stamp(jet,sway-5,3);
    ctx.drawImage(pixels(rows.map(row=>row.join(''))),phase*size,size);
  }
  return canvas;
}

export function climbingMiner(pixels:(rows:string[])=>HTMLCanvasElement) {
  const maps=new Map<string,T.CanvasTexture>();
  const material=new T.MeshBasicMaterial({alphaTest:.5,side:T.DoubleSide});
  const mesh=new T.Mesh(new T.PlaneGeometry(size/pixelsPerTile,size/pixelsPerTile),material);
  mesh.position.z=.14;
  mesh.visible=false;
  function equip(id:keyof typeof backs,gear:HeroArmour) {
    const key=id+Number(gear.heat)+Number(gear.mantle!=='none')+Number(gear.boots)+Number(gear.tank);
    let map=maps.get(key);
    if(!map) {
      map=new T.CanvasTexture(climbSheet(id,pixels,gear));
      map.colorSpace=T.SRGBColorSpace;
      map.minFilter=map.magFilter=T.NearestFilter;
      map.generateMipmaps=false;
      map.repeat.set(1/pixelsPerTile,.5);
      maps.set(key,map);
    }
    material.map=map;
  }
  return {mesh,equip,update(y:number,jetpack:boolean,tint:T.Color) {
    // Align the planted boot with the painted rung, accounting for camera tilt.
    const phase=T.MathUtils.euclideanModulo(Math.round(y*pixelsPerTile)-4,pixelsPerTile);
    material.map!.offset.set(phase/pixelsPerTile,jetpack ? 0 : .5);
    material.color.copy(tint);
  }};
}
