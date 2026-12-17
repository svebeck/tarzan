import * as T from 'three';
import { glow, noise, type miner } from './art.ts';

const art:Record<string,T.Texture>={};

function pixelMap(map:T.Texture) {
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;
  return map;
}

export async function loadEmberArt() {
  const loader=new T.TextureLoader();
  const urls={
    basalt:new URL('./assets/emberdeep/basalt.png',import.meta.url),
    fortress:new URL('./assets/emberdeep/fortress.png',import.meta.url),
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

// The material masks come from the diggable contour mesh. Anchor the pixel
// clusters in world space so opening the dam never moves the surrounding stone.
export function emberdeepRock() {
  const material=new T.MeshBasicMaterial({map:art.basalt,vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=`
      attribute vec4 terrainFinish;
      varying vec3 deposit;
      varying vec3 rock;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      deposit=terrainFinish.xyz;
      rock=position;
    `);
    shader.fragmentShader=`
      varying vec3 deposit;
      varying vec3 rock;
      float grain(vec2 p) { return fract(sin(dot(p,vec2(57.13,71.67)))*1782.6); }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=floor((rock.xy+vec2(.08,.33)*(.65-rock.z))*22.);
      vec3 slab=texture2D(map,p/211.).rgb;
      float grit=grain(p);
      float lum=dot(slab,vec3(.55,.35,.10));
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
      diffuseColor.rgb=stone;
    `);
  };
  return material;
}

const palette:Record<string,string>={
  k:'#100b1b',v:'#341831',b:'#62231c',B:'#a0471d',c:'#dc732b',g:'#ffa31a',y:'#ffdc52',w:'#fff8ca',
  p:'#ffbe81',s:'#ec7a46',r:'#eb1422',R:'#981326',t:'#0b3854',T:'#086484',a:'#19a1af',l:'#56d7ca',
  m:'#4f485f',M:'#9190a3',h:'#d5deea',W:'#ffffff',d:'#372438',e:'#ff5034'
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
  ],x,29.085,.46);
  const light=glow(texture,0xff8821,2.4,2.45,x,29.04,.5,.59);
  return {fire,light,update(tick:number){
    const value=noise(tick,x);
    fire.scale.y=.7+value*.64;
    fire.scale.x=noise(x,tick)>.5 ? 1 : -1;
    fire.position.y=28.81+fire.scale.y*.24;
    light.material.opacity=.45+value*.29;
  }};
}

export function emberdeepScenery(texture:T.Texture) {
  const root=new T.Group();
  const fortress=plane(art.fortress,1,1,0,0,-12);
  const gate=plane(art.gate,4.52,4.52,31.05,30.22,.21);
  const torches=[brazier(texture,29.27),brazier(texture,32.83)];
  for(const {fire,light} of torches) root.add(fire,light);
  const aura=glow(texture,0x9729ff,5,6,31.05,29.6,-1,.49);
  const furnace=glow(texture,0xff4218,13,5,21,25,-2,.6);
  root.add(fortress,gate,aura,furnace);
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
  function reset() {
    for(const wisp of wisps) {wisp.start=-10;wisp.puff.visible=false;}
    lastTick=-1;
  }
  return {root,steam,reset,update(time:number,cx:number,cy:number,halfWidth:number,halfHeight:number,cooled:boolean) {
    // Let the view pan over the fortress on narrow screens, keeping the eclipse in frame.
    const height=2.025*Math.max(halfHeight*1.012,halfWidth*9/16);
    const travel=height*8/9-halfWidth;
    const parallax=T.MathUtils.clamp((cx-21)*.43,-travel,travel);
    fortress.scale.set(height*16/9,height,1);
    fortress.position.set(cx-parallax,cy-12/7,-12);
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
