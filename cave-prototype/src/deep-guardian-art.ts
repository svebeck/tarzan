import {emberEye,emberhornPose,lanternPose,mothEye,mothPose,rootKingPose,rootMask} from './guardian-attacks.ts';
import {groundCut} from './guardian-spell-art.ts';
import {MathUtils} from 'three';
import type {BossIntro} from './boss-intro.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import {pixelRig} from './forest-enemies.ts';
import {pixelLayers as stack,recolor} from './pixel-sheet.ts';
import {deathFinish,topple} from './death-art.ts';
import {deepHazard,hazardCount,type DeepCaster} from './deep-attacks.ts';

// Hand-plotted at 22 px/tile from concepts/emberdeep/goldshaft-depths.png.
// Panels face right. Mirror paired parts around their shared centre seam.
const inks={
  k:'#100c1e',n:'#211831',d:'#372948',b:'#53466a',c:'#82789b',h:'#bcb9d7',w:'#fff4cc',
  r:'#8e2834',f:'#f44a1c',o:'#ff8e25',y:'#ffda58',p:'#fff7a4',
  a:'#4a2532',s:'#794339',u:'#ae6950',l:'#de9a64',m:'#ffd697',
  t:'#162c38',g:'#245350',v:'#467966',j:'#8bab74',z:'#d2d88a',
  B:'#343977',C:'#3f68a0',I:'#51acbf',T:'#83efdf',W:'#cefff3'
};
function flip(rows:string[]){
  const w=Math.max(...rows.map(r=>r.length));
  return rows.map(r=>r.padEnd(w,'.').split('').reverse().join(''));
}
function pair(rows:string[]){
  const mirrored=flip(rows);
  return rows.map((r,i)=>r.padEnd(mirrored[i].length,'.')+mirrored[i]);
}
const eye=pair([
  '......kkkkk','....kkrrfff','...krfooooy','..krfooyyyp','.krfoyyypwk',
  'krfooyyppwk','krooyypppkk','kroyyypppkk','kroyyypppkk','.kfoyyyppwk',
  '..kfooyyypk','...krfoooyy','....kkrffoo','......kkkkk'
]);
const pearl=pair([
  '.....kkk','...kkoyy','..koyppp','.koypppp','.kypwwpp','koywwwpp','koywwppy',
  'koypppyy','koyppyyy','kfyyyyyo','.koyyyoo','.kfooooo','..kffooo','...kkfff','.....kkk'
]);
const smooth=MathUtils.smoothstep;
type Rig=ReturnType<typeof pixelRig>;
type Pose=(m:PatrolMonster,time:number,wind:number,t:number,arrival:number)=>void;

// Emberhorn. Each seam is an edge of the armour, so it travels with the shell.
const shard=[
  '.............kkkkkkkkk','..........kkkbbcccbbbbkk','.......kkkcchhhhhccbbdddk',
  '.....kkcchwwwhhhhccbbdddkk','....kbbhwwwchhhccccbbdddddk',
  '...kbbcwhhbbccccccbbdddddbbk','..kbbchhccbbbbccbbddddddbbbk',
  '..kbcchcbbbddbbbdddddddccbbdk','.kbhccbbbdddddddddnndbbcbbbdk',
  '.kccbdbbbddddddnnnnddbbbdnddk','kbbbddbbddbbddnnnnnddddddnnnk',
  'kbbddbbddbbddnnnddddddddnnnak','kdddbbdddddddnnndbbddddnnnark',
  'kddbbddnnnnnndddbddddnnnnarrk','kdddddnnnnnnddbbddddnnnnafrk',
  'kdbddnnnnddbbbbddnnnnnnarfok','.kdddnnnnndddddnnnnnnnnrfokk',
  '.kddnnnnnnnndnnnnnnnnaffokk','..kndnnnnnnnnnnnnaarrfokk',
  '...krannnnnnnnaarrffokk','....kffrrraarrffookk','.....kkfooyyooookk',
  '.......kkkffkkk','..........kk'
];
const fracture=[
  '...............rr','................ff','.................of','.................fo','................fo',
  '..............rfo','.............ffy','..............fo','...............of','...............ryor',
  '..............rf..fo','.............rf....for','............rf.......ffor',
  '...........ro..........rfrr','..........rf','.........rr'
];
const armour=stack([shard,4,27],[shard,24,32],[shard,44,28],[shard,62,24],
  [shard,0,20],[shard,12,10],[shard,55,9],[shard,27,0],[shard,41,3],
  [shard,31,20],[shard,11,26],[shard,50,24],[shard,70,20],
  [fracture,8,14],[flip(fracture),34,11],[fracture,49,27]);
const horn=[
  '.........................kkk','......................kkkmwk','....................kkmmwwk',
  '..................kkmmmwwk','................kkmllmmwwk','...............kmlummmwwk',
  '..............kmlummmwwk','.............kmlummmwwk','............kmlummmwwk',
  '...........kmlummmwwk','..........kmlummmwwk','.........kmlummmwwk',
  '.........kulummmwwk','........kulummmwwk','........kuummmwwk',
  '.......kulumlmwwk','.......kululmwwk','......ksuluumwwk',
  '......ksulumwwk','......ksulumwwk','.....ksuulumwwk','.....ksuulumwwk',
  '.....ksuulmmwwk','.....ksuulmmwwk','.....ksuulmmwwk....k','.....ksuulmmwwk...kmk',
  '.....ksuulmmwwmkkmmwk','.....ksuuulmmmmlmmwk','......ksuulmmmmmmwk',
  '......ksuuuulmmmmwk','.......ksuulllmmwwk','.......ksuuulllmwwk',
  '...k....ksuuullmwwk','..kmk...ksuuulllmwwk','..klmk...ksuullmmwwmk',
  '..kulmmkkksuulllmmwwmk','..kslmwwmmluuulllmmwwmk','..kssulmmmluuullmmwwwwmkk',
  '.kaassullllluuulllmmmllmmk','kssasssuuuuuuuullllluuukk',
  'kassssaaaaasssuuuuuukkk','kasssaaaaaassssuukkk','kkkkkkkkkkkkkkkk'
];
const fang=['kkk','kmwkk','kummwkk','ksummwmk','.kslumwwk','..ksllmwwk',
  '...ksulmwwk','....ksulmwwk','.....ksulmwwk','......ksslmwk','.......ksumwk',
  '........kummk','.........kmmk','.........klmk','.........kmk','.........kk'];
const beetleHead=stack([shard,1,39],[shard,11,50],[horn,24,0],[shard,0,33],[fang,34,63]);
const brow=['kkk','kcckkkk','kbhhhcckkkk','kbbccchhhcckkkk','kddbbbcchhhcccckk','knddddbbbccchhcbbkk',
  'kkkknddddbbbbccchhckk','....kkkknddddbbbccchck','........kkkkndddbbbbck','............kkknnddddk',
  '...............kkkknnk','...................kkk'];
const tibia=[
  '...kkkkkkkk','..kchhhhbbbk','.kchhccbbbddk','kbhhcbddbbdddk','kbhcbdddbbdddk',
  'kbbbdnnddddddk','.kbbdnndddnnnk','..kddnnnnarrfk','...knnnarrfook',
  '....krfoyookkk','.....kkkbchhhkk','.......kdbbchhck','.......kddbbcchck',
  '........kddbbbcbbk','.........knddbbbbdk','.........kndddbbbdk','..........kndddbbdk',
  '...........kndddbdk','............knddddk','.............kndddbk','..............knddbk',
  '...............knnbk','................kndk','.................knk','..................kk'
];
const leg=stack([tibia,11,12],[tibia.slice(0,15),0,0]);
function scarab({piece}:Rig):Pose{
  const shell=piece(armour,-63,0,0);
  const px=emberEye.left+emberEye.width/2,py=emberEye.top+emberEye.height/2;
  const skull=piece(beetleHead,0,0,.03,px,py);
  const pupil=piece(eye,0,0,.004,emberEye.width/2,emberEye.height/2);
  skull.add(piece(flip(fang),21-px,py-66,-.01),pupil,piece(brow,15-px,py-46,.008));
  const legs=Array.from({length:6},(_,i)=>piece(i%3===0 ? flip(leg) : leg,0,0,i<3 ? -.04 : .06));
  return (m,time,wind,t)=>{
    const rush=t>=0 && t<m.rush;
    const pose=emberhornPose(m,m.attackTime===null ? wind : undefined);
    shell.position.y=Math.round(76+pose.lift+Math.sin(time*4))/22;
    skull.position.set(pose.x,pose.y,.03);
    if(m.opening)pupil.material.color.multiplyScalar(1.9+.45*Math.sin(time*10));
    for(let i=0;i<legs.length;i++){
      const phase=Math.sin(m.stride*.34+i*2.7);
      legs[i].position.x=Math.round(-64+i%3*34+(i<3?11:0)+phase*4)/22;
      legs[i].position.y=Math.round(leg.length+Math.max(0,phase)*(rush?7:3))/22;
      if(i<3)legs[i].material.color.multiplyScalar(.52);
    }
    shell.material.color.multiplyScalar(1+wind*(m.spell ? 1.65 : .55));
  };
}

// Lantern Maw. A soft throat sac swells behind the tucked foreleg.
const hide=[
  '..........kkkkkkkkkk','.......kkkjzzzzzjjjjkk','.....kkjjzzjjjvvjjjjvjkk',
  '....kjjzjjjvvvggvvjvvvvjk','...kjzjjvvgggvvjjvvvvvvvjk',
  '..kjjvvvgttgvjjjjjvggvvvvjk','.kjjjvvggtgvvvvjjvvgggvvvjk',
  '.kjjvvvvggvvvggvvvggggvvvvgk','kjjvvgvvvvvvvvgggvvvvvvjjvgk',
  'kjvvgvvggvvvvvgttgvvvjjzzvgk','kjvvvgggggvvvvvggvvvvgjjjvgk',
  'kvvvggggggvvjjvvvvggvvgvvggk','kvvgggvvvgvvjjvggggggvvvvggk',
  'kvvggvvvgvvvgggggttggvvvggtk','kgggggvvgvvggggggttgvvgggttk',
  'kggttgggvvgggttggggvggggtttk','.kgtggggggggtttggggggggtttk',
  '.kggggttgggggggggttgggttttk','..kggttttgggggggtttttttttk',
  '...ktttttttggtttttttttttk','....kkttttttttttttttttkk','......kkkkkkkkkkkkkkkk'
];
const cap=['....kkkk','..kkmmwmkk','.kmmwwmmlmk','kmmllmmllluk','kllllluuuusk',
  '.kassuusaak','..kkklukkk','....kluk','....kluk','....kusk','....kusk'];
const toad=stack([hide,1,29],[hide,20,37],[hide,39,34],[hide,49,21],
  [hide,0,15],[hide,17,7],[hide,36,9],[hide,57,14],[hide,32,28],[hide,16,24],
  [hide,48,30],[hide,32,41],[cap,18,0],[cap,7,5],[cap,40,6],[cap,31,21]);
const sac=pair([
  '......kkkaaaaaaaaaa','....kkasssssuuuuuuu','...kaassuuulllllmmm',
  '..kaassuullllmmmyyy','..kassuulllmmyyyyyy','.kassuulllmmyyypppp',
  '.kasuuulllmmyyppppp','kassuulllmmmyyppppp','kasuulllmmmyyyppwww',
  'kasuulllmmmyyyppwww','ksuuulllmmyyyyppppp','ksuulllmmmmyyyypppp',
  'ksuulllllmmmyyyyyyy','ksuuulllluummyyyyyy','kssuuulllluummyyyyy',
  'ksssuullllluummmyyy','kassuusuullluummmmm','.kassuusullluummmmm',
  '.kassssuuuulluummlm','..kassssuuuuluullll','...kaassssuuuulllll',
  '....kaassssssuuulll','.....kkaasssssuuuuu','.......kkaassssssss','.........kkkaaaaaaa',
  '............kkkkkkk'
]);
const lip=[
  '....................kkkkkkkkkkkkkkkk','.................kkkjzjjjzzzzzjjjjvvkk',
  '...............kkvjjjjjvjjjjjjjjjjjjvvkk','.............kkjjjjjvvvvvvvvvvvvvvjjjjjvk',
  '..........kkgjjjjvvvvvggttttttttgggvvvjjvk','.......kkgvjjjvvvggtttkkkssssuuuusstggvvvjk',
  '...kkkkgjjvvvggttkkkssuulllmmmmmmlllussstvvk','kkkvvvjjvvggttkkssulllmmmmmllllllmmmlllustgk',
  'kjjjjjvggttkkssulllmmmlllssssssssssuullmmllk','kvvvggttkkssulllmmllussskkkkkkkkkkkkssuulmklk',
  'kttttkksuulllmllusskkkkk............kkksullkk','ksssssullmluuusskkk....................ksslmk',
  '.kllmmlluusskkk.........................kusk','..kssuusskkk.............................kk',
  '...kkkkkk'
];
const toadHead=stack([hide,0,5],[hide,16,12],[eye,12,8],[lip,0,20]);
const lure=[
  '..............kkkkkkkkkkkkk','..........kkkkjjzzzzzzzjjjjkkk',
  '........kkjzzjjjjjvvvggvvvjjzjkk','.......kjjjjvvgggttttttttggvvjzjk',
  '.....kkzjvggtttkkkkkkkkkkttggvvjzk','....kjjjvttkkk...........kkttgvvjjk',
  '...kjjvgttk................kkttgvjzk','..kjjvggtk...................kttgvjk',
  '..kjvggtk.....................kkgvjk','.kjjvgttk......................kgvjk',
  '.kjvvgtk.......................kgvjk','kjjvggtk.......................kgvjk',
  'kjvvggtk.......................kgvjk','kvvggttk.......................kggtk',
  'kvvggttk.......................klluk','kgggttk.......................kmmyulk',
  'kggtttk........................kyyuk','kgttttk........................kluk',
  'kttttk.........................kluk'
];
const lamp=stack([pearl,1,4],[['........kk','.......kmuk','......kmulk','.....kmulluk','....kmlkklluk',
  '...kmlk..klluk','..kmlk....klluk','.kmlk......klluk','kmlk........klluk',
  'klk..........kluk','klk...........klk','klk...........klk','.klk.........klk',
  '..klk.......klk','...klk.....klk','....klk...klk','.....klk.klk','......klklk','.......klk','.......kok','........k'],0,0]);
const toe=[
  '.........kkjjjk','........kjzjjvvk','.......kjjjvggvk','......kjjvvgttvk',
  '.....kjjjvggggvk','....kjjvvggggvvk','...kjjvvgvvvvvvk','..kvvvggvvvvgvvk',
  '.kjvvggvvggggvvvk','kjvvggggtttgggvvvkk','kgttttttkkkttggvvvvkk',
  'kkkkkkkk...kkttgggjjjkk','.............kkktggjjjjkk','.................kkkjzzjjk',
  '....................kzzzzk','.....................kkkk'
];
const foot=stack([flip(toe),0,0],[toe,7,0],[toe,14,1]);
const forefoot=stack([hide,4,0],[foot,0,17]);
const thigh=stack([hide,0,13],[hide,5,0],[foot,0,27]);
function lantern({piece}:Rig):Pose{
  const back=piece(toad,-55,0,0);
  const legs=[piece(thigh,-64,thigh.length,.04),piece(thigh,-18,thigh.length,.07),piece(forefoot,23,forefoot.length,-.04)];
  const head=piece(toadHead,9,0,.06);
  const glow=piece(sac,4,0,.03);
  head.add(piece(lure,20,12,-.004));
  const lantern=piece(lamp,0,0,.01);
  head.add(lantern);
  return (m,time,introWind,_t,arrival)=>{
    const {headX,headY,lampX,lampY,wind,hop,breath}=lanternPose(m,arrival ? introWind : undefined);
    legs.forEach((v,i)=>v.position.y=((i===2?forefoot:thigh).length+Math.round(hop*8))/22);
    back.position.y=(73+breath)/22;
    head.position.set(headX/22,headY/22,.06);
    glow.position.set((9+Math.round(wind*4))/22,(39+breath)/22,.03);
    glow.material.color.multiplyScalar(m.opening ? .53 : 1+wind);
    const casting=m.spell && !m.opening;
    lantern.position.set(lampX/22,lampY/22,.01);
    if(casting)lantern.material.color.setRGB(.42,2.4+wind,3.8);
    else lantern.material.color.multiplyScalar(m.opening ? 1.9+.45*Math.sin(time*10) : 1+wind);
    legs[1].position.x=(-12+Math.round(Math.sin(m.stride)*2))/22;
  };
}

// Vesper Moth. The wing panels slide at their roots, keeping the eyes round.
const scale=[
  '...............kkkkkkkkkk','...........kkkkcccchhhhcckk','........kkkbbcccccccccccbbbk',
  '......kkbbccccbbbbbbbbbbBbbbk','....kkbbbbbBbbbbBBbbBBbBBbbbk',
  '...kBBBBBbbBBbbBBbbbbbbBBBbbbk','..kBBBbbbbBBBBbbbbBBbbbBBBBbbk',
  '.kBBbbbbBBBBBbbbbBBBBBBBbbBbbk','.kBbbbbBBBBBBBBBBbbBBBbBBBBbbk',
  'kBbbBBBBBBBbbBBBBBBBBBBBBBBbbk','kBBbBBBBBBbBBBBBbbBBbBBBbBBBbk',
  'kBBBBBbbBBBBBBBBBBBBBBBBBBBBBk','kBBBBBBBBBCCBBBBBBBBBBBBBBBCBk',
  'kBBBBBBCBBCIIBBCBBBBBBBCCCCCCk','kBBBBBBBCBCCIIBBCCCBBBBCCCCCCk',
  'kBBBBBCCCBBCIIICCCBBBBCCCICICk','.kBBCBCCCCCIIIIICCBCCCCIIIIIkk',
  '.kBBBCBCCIIIIITIIIICCCIIIIITk','..kBCCCCIIIITTTTIIIIIIITTTTk',
  '..kBCCCIIIITTWWTTTIIITTTTWk','...kCCIITTTWWkkkWTTTTTWWkk',
  '....kIITTWWkk...kkkWWkkk','.....kTWWkk........kk','......kkk'
];
const moon=[
  '....mmm','..kmmm..','..mmk','..mm','..mmk','.kmmm.....m','..mmmkk..mm',
  '..kmmmmmmmm','...kmmmmmm','.....mmm','............w','...........www','............w'
];
const eyelid=[
  '.............................kkkkkkkkk','..........................kkkcccbccck',
  '......................kkkkbcbbbbbcck','..................kkkkcbddddddddbbk',
  '..............kkkkcbbddnkkkkkkkkdk','...........kkkccbbdnkkk........kk',
  '.........kkcbdddnkkk','.......kkcbddnkkk','.....kkcbddnkk','....kbbddnkk',
  '...kbbdnkk','..kbbdkk','..kbdk','.kbdk','kbkk','kk'
];
const upper=stack([scale,0,23],[scale,12,16],[scale,22,22],[scale,40,16],
  [scale,24,7],[scale,41,2],[scale,54,0],[moon,64,5]);
const lower=stack([scale,0,0],[scale,6,12],[scale,14,24],[scale,26,17],[moon,33,23]);
const ribbon=[
  '...kkCBBk','...kICBBk','...kICBBk','...kICBBk','...kTICBBk','....kTICBBk',
  '....kTICBBk','.....kTICBBk','......kTICBBk','.......kTICBBk','........kTICBBk',
  '.........kTICBBk','.........kTICBBk','..........kTICBBk','..........kTICBBk',
  '..........kTICBBk','..........kTICBBk','.........kTICCBBk','........kTICCBBk',
  '.......kTTICCBk','......kTICCCBk','.....kTICCCBk','....kTICCCBk','...kTICCCBk',
  '..kTICBBkk','.kWTICBk','kWTICBk','kTICBk','kTICBk','kTICBk','kTICBBk',
  'kTTICBBk','.kTTICBBk','..kWTTICBk','...kkWTICBk','.....kkWTIk','.......kkWk'
];
const fluff=[
  '.........kkwwk','.......kkwmmwkk','.....kkwmmlmllkk','....kwmmmmlulluk',
  '...kwmmlmmullluk','..kwmmllmmullusk','..kmmlllmlllusak',
  '.kwmlulmmllluuak','.kmlullmllluuak','kmlullmlllusak','kluklmlllusak',
  'kukklllmlluk','kk.kmlmluk','..kwmluk','..kmluk','..kluk','..kk'
];
const tuft=stack([fluff,3,7],[fluff,9,13],[fluff,0,2],[fluff,12,1]);
const plume=[
  'kkk','kmmkk','..kmmkk..kk','...kmmmkkmmk','....kmmmluk','.....kmmmukk..kk',
  '......kmmmmkkmmk','.......kmmllmuk','........kmmmluukk..kk','.........kmmmmllkkmlk',
  '..........kmmmlmmllk','...........kmmmlukk','............kmmmllkk...kk',
  '.............kmmmmmkkkmlk','..............kkmmmmmllk','................kmmmukk',
  '.................kmmuk','..................kmmk','...................kluk',
  '....................kluk','.....................kluk','......................kk'
];
const mothFace=pair([
  'k..........','kuk.....k..','klukk..kuk.','.klmlkkllkk','..kmmllmlul',
  '..kullmlulb','..kduulubbb','..kkddbbbbb','..knkkdbbbd','..kkrfkdbbd',
  '..kkoyfkdbd','..kkryokdbd','...kkrrkdbn','....kkkndbn','......kndbn',
  '.......kndn','........knd','.........kn','..........k'
]);
const fur=stack([tuft,1,16],[flip(tuft),24,16],[tuft,11,26],[flip(tuft),18,26],
  [tuft,14,42],[tuft,14,53],[tuft,0,12],[flip(tuft),26,12],[mothFace,16,5]);
const feather=stack([ribbon,3,29],[ribbon,0,0],[moon,1,17]);
const dart=pair(['...k','..kW','..kT','.kIT','kCIT','kBIT','kBIT','kBIC','.kBC','.kBC','..kC','..kB','...k']);
function vesper({piece}:Rig):Pose{
  const face=piece(fur,0,0,.07,27);
  const wings=[-1,1].map(side=>{
    const plumeMesh=piece(plume,side*28,11,-.01);
    plumeMesh.scale.x=-side;
    face.add(plumeMesh);
    const top=piece(upper,0,0,0),bottom=piece(lower,0,0,-.02),tail=piece(feather,0,0,-.04);
    const pupil=piece(eye,mothEye.left,-mothEye.top,.08);
    top.add(pupil,piece(eyelid,10,-8,.085));
    top.scale.x=bottom.scale.x=tail.scale.x=side;
    return {side,top,bottom,tail,pupil};
  });
  return (m,time,wind,_t,arrival)=>{
    const {y,fold,wingX,wingY}=mothPose(m,arrival,arrival ? wind : undefined);
    face.position.y=y/22;
    for(const {side,top,bottom,tail,pupil} of wings){
      top.position.set(side*wingX/22,wingY/22,0);
      pupil.material.color.multiplyScalar(m.opening ? 1.9+.45*Math.sin(time*10) : 1+wind*.7);
      bottom.position.set(side*Math.round(7-fold*.45)/22,(y-16)/22,-.02);
      tail.position.set(side*Math.round(21+4*Math.sin(time*3+side))/22,Math.max(feather.length,y-39)/22,-.04);
      top.material.color.multiplyScalar(1+wind*.7);
    }
  };
}

// The Root King. Twisted lengths of bark are shared by the trunk, fists and floor shoots.
const knot=[
  '..........kkk','.........klmmkk','........kulllulk','.......ksllluuukk','......ksllluussulk',
  '.....ksllluusssulk','....ksllluussasulk','...kslluuussaasulk','..kslluussaaasksluk',
  '..kluuussaaakkksluk','.klluusaaakk..ksluk','.kluusaaakk...ksluk','kluusaaakk....ksluk',
  'kluusaaak.....ksluk','kluusaaak....ksuluk','klluusaaak..ksuluuk','.klluusaaakksuluuk',
  '..klluusaaasuluuk','...klluusassluuk','....klluusssuuk','.....klluusssuk',
  '......klluusssuk','.......klluusasuk','........klluusasuk','.........klluusaak',
  '..........kllusaaak','...........klusaak','............kusak','.............kkk'
];
const leaf=[
  '.......krk','....krkfrk...k','..kkfffoofkkrrk','..krffoofffffrk',
  '...krffoffffrk','kkkfffoofoffrkkk','krfffooffrfffrfk','.krfffrfrkrffrrk',
  '..krrkkkrkkrrkk','..krk..krk.krk','...k....k...k'
];
const vine=[
  '.kggjk','kggjvk','kgjvgk','kjvgk','kjvgk','kvvgk','kgvvgk','.kgvgk',
  '.kgvgk','.kgvgk','.kgvgk','.kgvk','.kgvk','.kgvk','.kgvk','.kgk','.kgk','.kk'
];
const twig=stack([flip(knot),2,12],[knot,16,2],[vine,9,22],[leaf,0,5],[leaf,17,0],[leaf,24,12]);
const trunk=stack([knot,4,0],[flip(knot),12,16],[knot,2,31],[knot,12,39],[flip(knot),0,49],[knot,14,54],
  [flip(knot),19,4],[knot,16,19],[flip(knot),4,32],[vine,1,16],[leaf,9,8]);
const grove=stack([trunk,16,9],[flip(trunk),0,2],[trunk,30,0],[flip(twig),2,0],[twig,35,2]);
const digit=pair(['...kkk','..klmu','.klmuu','kluusu','klussu','kussas','kusass',
  'klsasu','kusass','kusass','ksssaa','ksaaak','.kakk.','..k...']);
const fist=stack([knot,1,0],[flip(knot),13,0],[digit,5,16],[digit,14,18],[digit,21,14],[digit,0,12]);
const arm=stack([flip(knot),0,3],[knot,11,17],[flip(knot),6,34],[knot,13,44],
  [vine,0,13],[twig,0,0],[vine,17,41],[leaf,17,37],[fist,10,62]);
const roots=stack([knot,21,0],[flip(knot),9,7],[knot,23,17],[flip(knot),1,19],
  [knot,11,22],[flip(knot),31,24],[leaf,21,4]);
const mask=pair([
  '...kk...kkk....kk','..kmwkkkmwmk..kmw','..klmwwmmwmkkmmww',
  '.kulmmwwmmwwmmwwm','.klumlmwwmmwwmwwm','klummllmwwmmwwwwm','kullmlllmwmmwwwwm',
  'kulmmlllmmwmmwwwm','kulmluuullmmwwmwm','kulmussaslumwwmwm','kulmskkkkslumwmwm',
  '.klukkkkkkslmwmwm','.klukkkkkkkumwmwm','.klukkkkkkkumwmwm','..kuskkkkkklmwmwm',
  '..klukkkkkslmwmwm','...klussaallmwmwm','...klmllulllmwmwm','....klmullmlmwmwm',
  '....kumuslmlmwmwm','.....klukumlmmwmm','.....kuk.kmlmmwmm','......k..kulmmwmm',
  '.........kulmmwmm','..........klmlwmm','..........klulmwm','...........kulmwm',
  '...........kulmwm','............klmwm','............kulwm','.............klwm',
  '.............klmm','..............klm','..............klm','...............kl','................k'
]);
const crown=pair([
  '.........k................','........kyk...............','........kyk..........k....',
  '........kyk.........kyk...','k.......kyk.........kyk...','kyk.....kyk........kyk....',
  '.kyk....koyk.......kyk....','..kyk...koyk..k....kyk....','..kyyk..koyk.kyk..koyk....',
  '...koykkoyyk.kyk..koyk....','...kkoyyyoykkoykkkyyykkkkk',
  '.....kkkkooyyyyyyyyyyyoooo','........kkoykkkkkkyykkkkkk','.........koyk....koyk.....',
  '..........koyk...koyk.....','..........koyk...kyk......','...........kyk..kyk.......',
  '...........koykkyyk.......','............kooyyk........','.............kkk..........'
]);
const shoot=stack([knot,0,12],[leaf,1,3],[['...k','..klk','..klk','.kluk','.kluk','klusak','klsak','kusak','ksak','kk'],7,0]);
function woodland({piece}:Rig):Pose{
  const trunk=piece(grove,-36,0,0);
  const skull=piece(mask,0,0,.08,rootMask.width/2,0);
  skull.add(piece(crown,-26,16,-.01));
  const limbs=[-1,1].map(side=>{
    const fist=piece(arm,0,0,.03);
    const leg=piece(roots,side*3,roots.length,.02);
    fist.scale.x=leg.scale.x=side;
    return {fist,side};
  });
  return (m,time,introWind,_t,arrival)=>{
    const {wind,slam,x,trunkY}=rootKingPose(m,arrival ? introWind : undefined);
    trunk.position.y=trunkY/22;
    skull.position.set(x,(trunkY+2)/22,.08);
    if(m.opening)skull.material.color.multiplyScalar(1.9+.45*Math.sin(time*10));
    for(const {fist,side} of limbs){
      fist.position.x=side*(28+Math.round(wind*7))/22;
      fist.position.y=(arm.length+(slam ? 0 : Math.round(8+wind*39+(m.spell && !m.opening ? 20 : 0)+Math.sin(time*3+side)*2)))/22;
    }
  };
}

export function deepGuardian(style:DeepCaster|'beetle'){
  const rig=pixelRig(inks),{group,body,materials,piece}=rig;
  const pose=({beetle:scarab,toad:lantern,moth:vesper,elder:woodland})[style](rig);
  const hazards=style==='beetle' ? [] : Array.from({length:hazardCount(style,true)},()=>{
    const rows=style==='elder' ? shoot : style==='moth' ? dart : pearl;
    const hazard=piece(rows,0,0,1.3,Math.floor(Math.max(...rows.map(s=>s.length))/2),style==='elder' ? rows.length : rows.length/2);
    group.add(hazard);
    return hazard;
  });
  const sink=style==='elder' ? groundCut(materials) : undefined;
  const finish=deathFinish(body);
  return {group,update(m:PatrolMonster|null,time:number,acc:number,intro?:BossIntro){
    group.visible=!!m?.visible;
    if(!m?.visible)return;
    const arrival=1-(intro?.landing ?? 1);
    const age=m.attackTime===null ? -1 : m.attackTime+acc*m.attackRate;
    const t=age-m.rules.windup;
    const wind=intro?.pose ?? (smooth(age,0,m.rules.windup-.12)*(1-smooth(t,-.12,0)));
    body.position.set(m.x-(style==='beetle' ? m.facing*arrival*2 : 0),m.y-(style==='moth' ? 0 : arrival*2),1.05);
    body.rotation.z=0;
    body.scale.x=m.facing;
    for(const mat of materials)mat.color.setScalar(1+5*m.hitFlash);
    pose(m,time,wind,t,arrival);
    sink?.(body,m.y,m.travel?.progress ?? 0,7);
    if(style!=='beetle')hazards.forEach((v,i)=>{
      const h=deepHazard(m,style,i);
      v.visible=!!h;
      if(!h)return;
      v.position.set(h.x,h.y,1.32);
      if(style==='elder')v.scale.y=.17+h.rise*.83;
      if(style==='moth')v.rotation.z=-m.facing*.7;
    });
    if(!m.hearts)topple(body,m,1.25,1.05);
    finish.enemy(m);
  }};
}
