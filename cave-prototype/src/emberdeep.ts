import * as T from 'three';
import { glow, noise, type miner } from './art.ts';
import { COTTAGE_X, SURFACE_Y, type EmberScene, type StoryChapter } from './story.ts';
import { WIDTH } from './generator.ts';

const art:Record<string,T.Texture>={};

function pixelMap(map:T.Texture) {
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;
  return map;
}

export async function loadEmberArt(scene:EmberScene) {
  const loader=new T.TextureLoader();
  const urls={
    basalt:new URL('./assets/emberdeep/basalt.png',import.meta.url),
    ...(scene==='start' ? {
      sky:new URL('./assets/emberdeep/valley.png',import.meta.url),
      cottage:new URL('./assets/emberdeep/cottage.png',import.meta.url)
    } : scene==='snow' ? {
      sky:new URL('./assets/emberdeep/summit.png',import.meta.url),
      spruce:new URL('./assets/emberdeep/spruce.png',import.meta.url)
    } : {sky:new URL('./assets/emberdeep/fortress.png',import.meta.url)}),
    gate:new URL('./assets/emberdeep/gate.png',import.meta.url)
  };
  await Promise.all(Object.entries(urls).map(async ([name,url])=>{
    art[name]=pixelMap(await loader.loadAsync(url.href));
  }));
  art.basalt.wrapS=art.basalt.wrapT=T.RepeatWrapping;
  pixelHud();
}

function plane(map:T.Texture,w:number,h:number,x:number,y:number,z:number) {
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map,side:T.DoubleSide,alphaTest:.5
  }));
  mesh.position.set(x,y,z);
  return mesh;
}

const hillside=/* glsl */`
  float soil=step(.24,deposit.y+deposit.x+.08*grit);
  vec3 stone=slab*vec3(.62,.85,.82);
  if(soil>.5){
    float band=grain(floor((p+vec2(floor(p.y/6.)*4.,0.))/vec2(8.,5.)));
    stone=mix(vec3(.113,.023,.023),vec3(.39,.115,.029),band)*(.8+lum);
    if(grit>.89) stone*=.49;
    if(grit<.06) stone+=vec3(.12,.044,.011);
  }
  if(deposit.w>.39){
    vec2 brick=p/vec2(21.,10.);
    brick.x+=floor(brick.y)*.5;
    vec2 b=fract(brick);
    float seam=min(min(b.x,1.-b.x),min(b.y,1.-b.y)*.48);
    stone=seam<.048 ? vec3(.039,.015,.029) :
      vec3(.31,.17,.13)*(.42+grain(floor(brick))*.49+lum+grit*.14);
    if(b.x<.11 || b.y<.21) stone*=.55;
    if(b.y>.86 && b.x>.05) stone+=vec3(.21,.125,.061);
  }
  if(deposit.w<-.4) stone=vec3(.81,.39,.085)*(.8+grit*.28+lum);
  float tuft=grain(vec2(floor(p.x/2.),3.));
  if(deposit.x>.37+tuft*.29){
    stone=deposit.x<.85 ? vec3(.034,.12,.019) : vec3(.18,.36,.017);
    stone*=.53+.67*tuft+.42*grit;
    if(grain(floor(p/vec2(4.,3.)))>.76) stone*=.48;
  }
  if(deposit.z>.3){
    vec3 lip=deposit.x>.5 ? vec3(.56,.76,.045) : deposit.w<-.5 ? vec3(1.,.72,.24) : vec3(.56,.32,.14);
    stone=mix(stone,lip,deposit.z>1.5 ? .82 : .21+.45*grit);
  }
`;

const snowfield=/* glsl */`
  vec3 stone=vec3(.009,.013,.067)+lum*vec3(.45,.7,1.66);
  if(grit>.83) stone*=.8;
  if(deposit.y>.34+.07*grit){
    float streak=fract((p.x+p.y*.85)/29.);
    float gleam=step(.83,streak)*.2+step(.94,streak)*.25;
    stone=mix(vec3(.004,.084,.35),vec3(.019,.63,.94),deposit.y*.92)+gleam+lum*.6;
    if(deposit.z>.2) stone=mix(stone,vec3(.39,.98,1.),.65);
  }
  float lip=deposit.x+.12*grain(vec2(floor(p.x/3.),4.));
  if(lip>.42){
    stone=lip<.62 ? vec3(.063,.13,.43) : lip<.84 ? vec3(.19,.42,.81) : vec3(.56,.79,.99);
    if(rock.z>1.4 || deposit.z>.25) stone=vec3(.85,.96,1.);
    if(grit>.92) stone+=.21;
  }
  if(deposit.w>.45){
    float joint=mod(p.y,9.);
    stone=joint<1. ? vec3(.024,.009,.031) :
      vec3(.26,.061,.027)*(.53+grain(floor(p/vec2(7.,2.)))*.72+.21*grit);
    if(mod(p.x,22.)<2.) stone*=.36;
    if(joint>7.) stone+=vec3(.27,.114,.05);
  }
  if(deposit.z>1.5 && deposit.x+deposit.y>.25) stone=deposit.y>.5 ? vec3(.29,.98,1.) : vec3(.89,.97,1.);
`;

// The material masks come from the diggable contour mesh. Anchor the pixel
// clusters in world space so opening the dam never moves the surrounding stone.
export function emberdeepRock(scene:EmberScene) {
  const material=new T.MeshBasicMaterial({map:art.basalt,vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=`
      attribute vec4 terrainFinish;
      varying vec4 deposit;
      varying vec3 rock;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      deposit=terrainFinish;
      rock=position;
    `);
    shader.fragmentShader=`
      varying vec4 deposit;
      varying vec3 rock;
      float grain(vec2 p) { return fract(sin(dot(p,vec2(57.13,71.67)))*1782.6); }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=floor((rock.xy+vec2(.08,.33)*(.65-rock.z))*22.);
      vec3 slab=texture2D(map,p/211.).rgb;
      float grit=grain(p);
      float lum=dot(slab,vec3(.55,.35,.10));
      ${scene==='start' ? hillside : scene==='snow' ? snowfield : `
      vec3 stone=slab*vec3(.78,.89,1.12);
      float heat=exp(-length(rock.xy-clamp(rock.xy,vec2(17.,22.),vec2(25.,25.)))*1.6);
      float magic=exp(-distance(rock.xy,vec2(31.,28.))*.95);
      stone+=vec3(.68,.045,.009)*heat*(lum*4.+.16)+vec3(.28,.023,.55)*magic*(lum*3.+.15);

      float edge=deposit.z;
      float clay=step(.45,deposit.x+.11*grit);
      float glass=step(.38,deposit.y+.1*grit);
      if(clay>.5) {
        vec2 block=p/vec2(14.,13.);
        block.x+=floor(block.y)*.45;
        vec2 b=fract(block);
        vec2 border=min(b,1.-b);
        float seam=min(border.x,border.y);
        float tint=grain(floor(block));
        stone=seam<.05 ? vec3(.14,.013,.008) : seam<.13 ? vec3(.38,.048,.009) :
          vec3(.95,.218,.042)*(.60+.5*tint);
        if(grit>.89) stone*=.49;
        if(b.y>.88 && b.x>.12) stone+=vec3(.5,.205,.035);
      }
      if(glass>.5) {
        stone=lum<.052 ? vec3(.019,.003,.042) : lum<.125 ? vec3(.082,.004,.14) :
          lum<.24 ? vec3(.29,.012,.44) : vec3(.86,.14,1.);
      }
      if(edge>.1) {
        vec3 rim=glass>.5 ? vec3(.82,.20,1.) : vec3(1.,.34,.04);
        if(rock.y<=25.1 && rock.x<16.) rim=vec3(.01,.45,.52);
        float blend=edge>1.5 ? .38+grit*.68 : .05+step(.77,grit)*.23;
        stone=mix(stone,rim,blend);
        if(grit>.91) stone+=vec3(.37,.32,.11);
      }
      `}
      diffuseColor.rgb=stone;
    `);
  };
  return material;
}

const palette:Record<string,string>={
  k:'#100b1b',v:'#341831',b:'#62231c',B:'#a0471d',c:'#dc732b',g:'#ffa31a',y:'#ffdc52',w:'#fff8ca',
  p:'#ffbe81',s:'#ec7a46',r:'#eb1422',R:'#981326',t:'#0b3854',T:'#086484',a:'#19a1af',l:'#56d7ca',
  m:'#4f485f',M:'#9190a3',h:'#d5deea',W:'#ffffff',d:'#372438',e:'#ff5034',
  f:'#768a3c',F:'#b1bd51',j:'#434e2d',J:'#253327',u:'#63286f',U:'#ae49a3',n:'#ffc697'
};
function pixels(rows:string[]) {
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(...rows.map(row=>row.length));
  canvas.height=rows.length;
  const ctx=canvas.getContext('2d')!;
  rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if(key!=='.') {
      ctx.fillStyle=palette[key];
      ctx.fillRect(x,y,1,1);
    }
  }));
  return canvas;
}

function sprite(rows:string[],x:number,y:number,z:number) {
  const canvas=pixels(rows);
  return plane(pixelMap(new T.CanvasTexture(canvas)),canvas.width/22,canvas.height/22,x,y,z);
}

// Keep the story rig's joints, poses and warp animation under each pixel costume.
type Actor={group:T.Group;head:T.Group};
export function dressRaid(wife:Actor,child:Actor,trolls:Actor[],wizardHead:T.Group) {
  const replace=(head:T.Group,rows:string[],y:number,z:number)=>{
    for(const child of head.children) child.visible=false;
    head.add(sprite(rows,0,y,z));
  };
  replace(wife.head,[
    '...kkkkkk.....','..kBccBBBkk...','.kBccBBbbcBk..','kBcBBbbccBBbk.',
    'kbBBbbBpsssbk.','kbbbbbpnpppk..','kbbspbpppkpk..','.kbpsspppkwk..',
    '.kbbbspsppppk.','kbbBbsspbbpk..','kbBbbkssppk...','kBbbk.kkkk....',
    '.kbk..........'
  ],.02,.205);
  wife.group.add(sprite([
    '...kwwwwkk....','..kReWWWrrk...','..krrewwrrk...','..kRrrwrrRk...',
    '..kRrrerrRk...','..kbbggbbbk...','..kRhhWWhRk...','.kRrhWWWhrrk..',
    '.kRrhWWhhrrk..','kRrrhWhhhrRRk.','kRRRhhhhRRRRk.','.kkkkkkkkkkk..'
  ],.01,.70,.217));
  replace(child.head,[
    '....kk..kk....','..kkcckkcgk...','.kccggcccBBk..','kBcgccBBccBBk.',
    'kBcBBBspBpsbk.','kbbbbspppppk..','kbpsbppppkpk..','.kpssspppkwk..',
    '.kbbpsppppppk.','..kbbsspbppk..','....ksspppk...','.....kkkkk....'
  ],.01,.211);
  child.group.add(sprite([
    '.kgyyygggk..','kgggggygggk.','kgggkgkgggk.','kcgggggggck.',
    'kBccccccBbk.','kTTbbybbTTk.','kTtTTTTTttk.','ktTttttTttk.','.kkkkkkkkk..'
  ],0,.748,.209));
  for(const troll of trolls) replace(troll.head,[
    '....kkkkkkk.....','..kkjffFFffkk...','.kjffFFFFFfffk..','kkjffjjjfffjjk..',
    'kFjffFffjjjkkk..','.kffjfjjkkgyrk..','..kjfjjfrkeekk..','..kjjffFFfffffk.',
    '..kJjfwwffFfwfk.','..kJjjwhkkkbwhk.','..kJjfhhffffhwk.','...kJjfffffffk..',
    '....kkjjjjjjk...','......kkkkkk....'
  ],0,.33);
  replace(wizardHead,[
    '..kk.................','..kUkkk..............','...kuUUkk............',
    '...kvuUUUkk..........','....kvuUUUuk.........','....kvvuUUUuk........',
    '....kvvuuUUUuk.......','...kvvvvvuuUUuk......','...kbbbbbgggbbk......',
    '..kBBcccgwwgcccBk....','kkvuuuuuvbybuuuukkk..','kkuUUuuuvvvvvvuuuUkk.',
    '..kkvvvvvkkvkkkkkk...','....kvuuukkkkkkk.....','....kvuukkekkkrek....',
    '....kvuvkkrekkykk....','....kvuvkkkMmmMMk....','.....kvvkmMhhMhhMk...',
    '.....kvvkmMkkkMmk....','......kvkmMhMMMmk....','.......kkmMhhMmk.....',
    '.........kmMMmk......','..........kmmk.......','...........kk........'
  ],.179,.505);
}

const helm=[
  '.......kkkkkkk......',
  '.....kkgyygggck.....',
  '....kgywwyygggckkkk.',
  '...kgyyygggckkbkywk.',
  '...kyyggggcBkgykwwk.',
  '..kBggggccBBkgckwwk.',
  '..kccccBBBbbkkbkyyk.',
  '.kkbbbbbbbbbbbckkkk.',
  'kccgggggggggggggck..',
  '.kkkkkkkkkkkkkkkkk..',
  '...kbbkkssppppkk....',
  '...kbsskpsppppkk....',
  '...kbppbppppppkwk...',
  '....kbsbsspppppppk..',
  '....kkbbbbssppppsk..',
  '.....kRrrrbssbbbk...',
  '.....kRrrrrrrrkk....',
  '......kkRRRRkk......',
  '........kkkk........'
];
const jacket=[
  '..kkkkk..kkkkkk.....',
  '.kcggcckkrrrrrrkk...',
  'kBcBBcckRRRrrrRk....',
  'kBBggBBkttTaTTTBk...',
  'kbbbbbbktTaTTTtBk...',
  'kBcgygBktTTTTTtBk...',
  'kBcbybBktTTTTttBk...',
  'kBbbbbbktTtttttck...',
  'kbBBBbbkbbbbbgyyk...',
  'kbBbbbkktTTttggbk...',
  '.kkkkk.ktTtttttk....',
  '.......kkkkkkkk.....'
];
const pick=[
  '.........kkk......',
  '..........kMhk....',
  '..........kMWhk...',
  '...........kMWhk..',
  '...........kkhhk..',
  '...........kcbMhk.',
  '.kkkkkkkkkkkkbMhk.',
  'kbcBBccgccccccbbk.',
  'kbbBBBBBBBBbbbbmk.',
  '.kkkkkkkkkkkkbMhk.',
  '...........kccMhk.',
  '...........kkMhk..',
  '...........kMWhk..',
  '..........kMhhk...',
  '..........kMhk....',
  '..........kk......'
];
const glove=[
  '...kkkkk........',
  '..kaaaTTkk......',
  '.kaTTTTTtkkk....',
  '.kTTTTttkpppk...',
  '.ktttttbpsppsk..',
  '..kkkkkksspbbk..',
  '........kbbkk...'
];

function lanternBeam() {
  const canvas=document.createElement('canvas');
  canvas.width=72; canvas.height=34;
  const ctx=canvas.getContext('2d')!;
  for(let i=0;i<12;i++){
    ctx.fillStyle='rgba(255,199,92,'+Math.pow(1-i/12,2)*.49+')';
    ctx.fillRect(i*6,15-i,6,4+i*2);
  }
  const beam=plane(pixelMap(new T.CanvasTexture(canvas)),72/22,34/22,.43+36/22,.395,-.25);
  beam.material.alphaTest=0;
  beam.material.transparent=true;
  beam.material.depthWrite=false;
  beam.material.blending=T.AdditiveBlending;
  return beam;
}

export function emberdeepMiner(avatar:ReturnType<typeof miner>) {
  const {head,torso,arm,grip,blockMaterial,clothMaterial}=avatar;
  const face=sprite(helm,.035,.231,.19);
  const clothes=sprite(jacket,-.125,.144,.085);
  const hand=sprite(glove,.165,0,.139);
  const tool=sprite(pick,.19,0,.06);
  const scarf=sprite([
    '...rrrrr......rrrk',
    '..reeerrrr..krrrrk',
    '.rrrRRRrrrrrrrrRk.',
    'rrR..RRRRRRRRRkk..',
    '..rR...kkkkkk.....',
    '.rr...............'
  ],-.525,.39,.01);
  const beam=lanternBeam();
  head.add(face,beam);
  torso.add(clothes,scarf);
  arm.add(hand);
  grip.add(tool);
  return {update(time:number,speed:number,lit:boolean) {
    tool.visible=avatar.pickaxe.visible;
    tool.scale.copy(avatar.pickaxe.scale);
    beam.visible=lit;
    scarf.rotation.z=Math.round(7*Math.sin(time*8))/45-Math.min(.25,Math.abs(speed)*.04);
    scarf.position.y=.39+Math.round(Math.sin(time*10))/22;
    face.material.color.copy(blockMaterial.emissive).multiplyScalar(blockMaterial.emissiveIntensity).add(blockMaterial.color);
    clothes.material.color.copy(clothMaterial.color);
    hand.material.color.copy(face.material.color);
  }};
}

function pixelHud() {
  const icons:Record<string,string[]>={
    hands:[
      '...p.p.p....','..pppppp.p..','..spspsppp..','..spspspsp..','..spwpppsp..',
      'p.sppppppp..','sppppppppp..','.sppppppps..','..spppppss..','...ssppss...','....ssss....'
    ],
    pickaxe:[
      '..hhhhh.......','....MMWhh.....','......MMWh....','.......bgWh...','......bgyMWh..',
      '.....bgy..MWh.','....bcg....Mh.','...bcg......M.','..bcg.......M.','.bcg..........','bcg...........','bb............'
    ],
    drill:[
      '.........hhM.','.......hhWMm.','......WMmMmm.','....hhWMm..m.','...hWMm.mhhm.',
      '..hWm..hhMm..','..mm.hhMmm...','.hhWMmmm.....','.WMmm........','hm...........'
    ],
    grapple:[
      '.......hhhhh..','......hMMmMhh.','.....hMm...MM.','.....hm....mh.','......m..mhh..',
      '........hMm...','.......hMm....','......hMm.....','...g.gMm......','...cgg........','..Mmcg........','.Mm...........','Mm............'
    ],
    shovel:[
      '.........gc...','........gbgc..','.......gb.bc..','.......cgcc...','.......bc.....',
      '......bc......','...h.bc.......','..hWhc........','.hWMhh........','hWMmMm........','hMmMm.........','hMMm..........','mmm...........'
    ]
  };
  for(const [name,rows] of Object.entries(icons)){
    const icon=pixels(rows);
    icon.setAttribute('aria-hidden','true');
    document.querySelector('#tool-select [data-tool="'+name+'"]')!.replaceChildren(icon);
  }
  for(const heart of document.querySelectorAll('#health span')) {
    heart.replaceChildren(pixels([
      '..kkk...kkk..','.keeek.keeek.','keWrrrkrrrrrk','kewrrrrrrrrrk',
      'krrrrrrrrrrRk','kRrrrrrrrrrRk','.kRrrrrrrrRk.','..kRrrrrrRk..',
      '...kRrrrRk...','....kRrRk....','.....kRk.....','......k......'
    ]));
  }
}

function brazier(texture:T.Texture,x:number) {
  const fire=sprite([
    '....e.....','....g.....','...eg.....','...rge..e.','..eggg.eg.',
    '..egygegg.','.egyygggye','.ggywyygge','egyywwyyge','.ggwwwwyg.','..gywwwg..'
  ],x,1.085,.46);
  const light=glow(texture,0xff8821,2.4,2.45,x,1.04,.5,.59);
  return {fire,light,update(tick:number){
    const value=noise(tick,x);
    fire.scale.y=.7+value*.64;
    fire.scale.x=noise(x,tick)>.5 ? 1 : -1;
    fire.position.y=.81+fire.scale.y*.24;
    light.material.opacity=.45+value*.29;
  }};
}

function homestead(root:T.Group,texture:T.Texture) {
  const cottage=plane(art.cottage,6,5.25,COTTAGE_X,SURFACE_Y+2.55,-.34);
  const windows=glow(texture,0xffac37,2.7,2.3,COTTAGE_X+1,SURFACE_Y+1.43,-.2,.35);
  const backing=art.basalt.clone();
  backing.repeat.set(WIDTH/9,SURFACE_Y/9);
  const wall=plane(backing,WIDTH,SURFACE_Y,WIDTH/2,SURFACE_Y/2,-1.8);
  wall.material.color.setHex(0x71443a);
  root.add(cottage,windows,wall);
  const smoke=sprite(['..hhhh...','.hWWWWWh.','hWWWWWWWh','hWWWWWWh.','.hhhhhh..'],0,0,-.8);
  smoke.material.transparent=true;
  smoke.material.depthWrite=false;
  const puffs=Array.from({length:7},()=>{
    const puff=smoke.clone();
    puff.material=smoke.material.clone();
    root.add(puff);
    return puff;
  });
  const flowers=[
    ['..yy.','..wy.','...a.','.a.a.','..aa.','...t.'],
    ['.er..','.yer.','..a..','..a.a','..aa.','..t..']
  ];
  for(let i=0;i<32;i++) {
    const x=7+noise(i,73)*32;
    if(x>15.9 && x<30) continue;
    root.add(sprite(flowers[i%2],x,SURFACE_Y+.065,-.14));
  }
  return (time:number)=>{
    windows.material.opacity=.29+.04*Math.sin(time*5);
    puffs.forEach((puff,i)=>{
      const age=(time*.24+i/7)%1;
      puff.position.set(COTTAGE_X+1.82+age*.88+age*.19*Math.sin(age*12+time),SURFACE_Y+4.82+age*2.35,-.84);
      puff.scale.setScalar(.52+age*2.3);
      puff.material.opacity=.53*(1-age);
    });
  };
}

function winterForest(root:T.Group,texture:T.Texture) {
  const forest=new T.Group();
  root.add(forest);
  // The distant forest and its ridge scroll together across the two ravines.
  const ridge=new T.Shape();
  ridge.moveTo(-12,10);
  for(let i=0;i<44;i++) {
    const x=i*2.7-9;
    const bank=(x<14 ? 41 : x<47 ? 34 : x<55 ? 38 : x<76 ? 42 : 45)-4+noise(i,3);
    ridge.lineTo(x-.6,bank);
    ridge.lineTo(x+.5,bank-.15);
    ridge.lineTo(x+1.4,bank-.74);
    const h=4.8+noise(i,7)*5.4;
    const tree=plane(art.spruce,h*.54,h,x,bank-.4+h*.5,-6-noise(i,5)*2);
    tree.material.color.setHex(i%3===0 ? 0x7577cd : 0x9ca6fb);
    forest.add(tree);
  }
  ridge.lineTo(112,10);
  const slope=new T.Mesh(new T.ShapeGeometry(ridge),new T.MeshBasicMaterial({color:0x242858}));
  slope.position.z=-8.5;
  forest.add(slope);
  for(const [x,y,h] of [[4.7,41,6.45],[11.3,41,3.8],[14.2,41,5.2],[48.5,38,5.1],
    [61,44,4.7],[64,44,6],[78.4,45,5.6],[87.8,46,3.8]]) {
    root.add(plane(art.spruce,h*.54,h,x,y+h*.5-.24,-.56));
  }
  // Timber frame behind the shovel shelter on the climb out of the pools.
  for(const [x,base,dir] of [[53.5,40.5,1],[57.5,42.5,-1]]) {
    const post=sprite(['kdbBcBbk','kdbBcBbk','kdBbcBbk','kdBbcBbk','kdbBcBbk',
      'kdbBccbk','kdBBcBbk','kdbBcBbk'],x,(47.2+base)/2,-.55);
    post.scale.y=(47.2-base)*22/8;
    const brace=post.clone();
    brace.scale.set(.8,5.5,1);
    brace.position.set(x+dir*.61,46.47,-.49);
    brace.rotation.z=-dir*Math.PI/4;
    root.add(post,brace);
  }
  const lamp=sprite([
    '....kmk....','....kmk....','....kmk....','....kmk....','....kmk....',
    '....kmk....','....kmk....','....kmk....','...kMMmk...','..kmbcbmk..',
    '.kbbBcBbbk.','kBBBBBBBBBk','.kgyyyyygk.','.kgywwwygk.','.kgywwwygk.',
    '.kgywwwygk.','.kcgyyygck.','kBBBBBBBBBk','.kkkkkkkkk.'
  ],55.5,46.66,-.42);
  const light=glow(texture,0xff9632,3,3,55.5,46.46,-.2,.7);
  root.add(lamp,light);
  return (time:number,cx:number)=>{
    forest.position.x=(cx-43)*.13;
    light.material.opacity=.7+.09*Math.sin(time*8);
  };
}

export function emberdeepScenery(texture:T.Texture,scene:EmberScene) {
  const root=new T.Group();
  const sky=plane(art.sky,1,1,0,0,-12);
  const gateway=new T.Group();
  const gate=plane(art.gate,4.52,4.52,0,2.22,.21);
  const torches=[brazier(texture,-1.78),brazier(texture,1.78)];
  for(const {fire,light} of torches) gateway.add(fire,light);
  const aura=glow(texture,0x9729ff,5,6,0,1.6,-1,.49);
  gateway.add(gate,aura);
  const furnace=glow(texture,0xff4218,13,5,21,25,-2,.6);
  furnace.visible=scene==='cave';
  root.add(sky,gateway,furnace);
  const outdoors=scene==='start' ? homestead(root,texture) : scene==='snow' ? winterForest(root,texture) : null;
  const motes=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial(),76);
  motes.frustumCulled=false;
  const colors=[0xff741f,0xffcf43,0xe54412,0xff8530,0xffefa0];
  for(let i=0;i<motes.count;i++) motes.setColorAt(i,new T.Color(colors[i%colors.length]));
  root.add(motes);
  const matrix=new T.Matrix4();
  const plume=sprite([
    '....hhh.....','...hWWWh....','..hWWWWWhhh.','.hWWWWWWWWWh',
    'hWWWWWWWWWWh','hWWWWWWWWWh.','.hhWWWWWWh..','...hhhhhh...'
  ],0,0,0);
  plume.material.transparent=true;
  plume.material.depthWrite=false;
  const wisps=Array.from({length:24},()=>{
    const puff=plume.clone();
    puff.material=plume.material.clone();
    puff.visible=false;
    root.add(puff);
    return {puff,start:-10,x:0,y:0};
  });
  let nextPuff=0,lastTick=-1;
  function steam(x:number,y:number,time:number) {
    for(let i=0;i<3;i++) {
      const wisp=wisps[nextPuff++%wisps.length];
      wisp.start=time+i*.09;
      wisp.x=x;
      wisp.y=y;
    }
  }
  function reset(chapter:StoryChapter|null) {
    if(chapter?.portal) gateway.position.set(chapter.portal.x,chapter.portal.y-.88,0);
    for(const wisp of wisps) {wisp.start=-10;wisp.puff.visible=false;}
    lastTick=-1;
  }
  return {root,steam,reset,update(time:number,cx:number,cy:number,halfWidth:number,halfHeight:number,cooled:boolean,showPortal:boolean) {
    gateway.visible=showPortal;
    const height=(scene==='cave' ? 2.025 : 2.15)*Math.max(halfHeight*1.012,halfWidth*9/16);
    const travel=height*8/9-halfWidth;
    const scroll=scene==='snow' ? (cx-WIDTH/2)*.09 : (cx-21)*.43;
    const parallax=T.MathUtils.clamp(scroll,-travel,travel);
    sky.scale.set(height*16/9,height,1);
    sky.position.set(cx-parallax,cy-12/7,-12);
    outdoors?.(time,cx);
    const tick=Math.floor(time*15);
    if(tick===lastTick) return;
    lastTick=tick;
    for(let i=0;i<wisps.length;i++) {
      const {puff,start,x,y}=wisps[i],age=(time-start)/1.45;
      puff.visible=age>=0 && age<1;
      if(!puff.visible) continue;
      puff.position.set(x+Math.sin(age*7+i)*.28,y+.2+age*(2.5+noise(i,9)),.79);
      puff.scale.setScalar(.7+age*2.2);
      puff.material.opacity=.83*(1-age);
    }
    for(const torch of torches) torch.update(tick);
    if(scene!=='cave') {
      motes.visible=false;
      aura.material.opacity=.6+.12*Math.sin(time*3);
      return;
    }
    aura.material.opacity=(cooled ? .72 : .35)+.12*Math.sin(time*3);
    furnace.material.opacity=(cooled ? .09 : .43)+.055*Math.sin(time*5);
    motes.count=cooled ? 18 : 76;
    for(let i=0;i<motes.count;i++) {
      const t=(noise(i,12)+time*(.21+.37*noise(i,7)))%1;
      const far=i<18;
      const x=far ? 9+noise(i,1)*23 : 17.2+noise(i,1)*7.5;
      const r=far ? .045 : t<.34 ? .075 : .046;
      matrix.makeScale(r,r*(i%3===0 ? 1.7 : 1),1)
        .setPosition(x+.31*Math.sin(i+t*6),25+t*(far ? 9 : 1+3.1*noise(i,3)),far ? -3 : .78);
      motes.setMatrixAt(i,matrix);
    }
    motes.instanceMatrix.needsUpdate=true;
  }};
}
