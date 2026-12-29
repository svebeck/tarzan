import * as T from 'three';
import { LAGOON_Y } from './environments.ts';
import { WIDTH } from './generator.ts';
import { CAMERA_DISTANCE, CAMERA_LIFT, snapPixel } from './render-scale.ts';
import { LIQUID_FRONT, noise } from './art.ts';
import { stormFlash } from './storm-art.ts';
import { swampBanks, type JunglePlan } from './jungle-levels.ts';

// Painted shorelines below the waterfall spray, in pixels from the top.
const SEA_UV=1-545/941;
const SWAMP_UV=1-586/941;
const TILT=CAMERA_LIFT/CAMERA_DISTANCE;
export const WATER_EDGE=LAGOON_Y-LIQUID_FRONT*TILT;

export class Lagoon {
  readonly seaView={value:new T.Vector3()};
  readonly seaMap={value:null as T.Texture|null};
  readonly seaTime={value:0};
  readonly dusk={value:false};
  readonly marsh={value:false};
  readonly monsoonLight={value:-1};
  readonly rainMix={value:0};
  readonly shoreUV={value:SEA_UV};
  readonly banks={value:new T.Vector4(0,1,WATER_EDGE,WATER_EDGE)};

  setSwamp(jungle?:JunglePlan,rain=false) {
    this.monsoonLight.value=jungle && rain ? 0 : -1;
    this.rainMix.value=rain ? 1 : 0;
    this.marsh.value=!!jungle;
    this.shoreUV.value=this.marsh.value ? SWAMP_UV : SEA_UV;
    // Both swamp basins share one painted horizon. Change elevation only
    // over the dry ridge in between them, never across an exposed surface.
    if(jungle) {
      const {from,to,lower,upper}=swampBanks(jungle);
      this.banks.value.set(from,to,lower-LIQUID_FRONT*TILT,upper-LIQUID_FRONT*TILT);
    } else this.banks.value.set(0,1,WATER_EDGE,WATER_EDGE);
  }

  centerY(cx:number,cy:number,offset:number,height:number) {
    const {x,y,z,w}=this.banks.value;
    const edge=T.MathUtils.lerp(z,w,T.MathUtils.smoothstep(cx,x,y));
    // Leave enough surface to see past the rear of the pool while diving.
    const minimum=edge+.58+height*(.5-this.shoreUV.value);
    return snapPixel(Math.max(cy+offset,minimum));
  }

  update(time:number,cx:number,cy:number,width:number,height:number,map:T.Texture|null,shade=this.rainMix.value) {
    this.rainMix.value=shade;
    // Use the final snapped panorama transform for both materials. The
    // visible panorama can be a cached view from an earlier chapter.
    if(this.monsoonLight.value>=0) this.monsoonLight.value=stormFlash(time);
    this.seaMap.value=map;
    this.seaView.value.set(cx,width,cy+height*(this.shoreUV.value-.5));
    this.seaTime.value=Math.floor(time*9)/9;
  }

  // The simulated fluid stops at solid tiles. This sheet of water lies in
  // front of the terrain cutaway (z=.65) but behind the playable actors.
  foreground(dock?:{left:number;right:number}) {
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{dryDock:{value:new T.Vector2(dock?.left??0,dock?.right??0)}},
      vertexShader:`
        ${projection}
        varying vec2 seaPoint;
        void main() {
          vec4 world=modelMatrix*vec4(position,1.);
          seaPoint=projectSea(world.xyz);
          gl_Position=projectionMatrix*viewMatrix*world;
        }
      `,
      fragmentShader:`
        ${lagoonShader}
        varying vec2 seaPoint;
        uniform vec2 dryDock;
        void main() {
          float below=nearEdge(seaPoint.x)-seaPoint.y;
          if(below<0.) discard;
          float opacity=mix(.81,.36,smoothstep(0.,2.7,below));
          // The dock contains its own raised water. Keep the surf off the
          // floor, feathering into the sea tint down the outer stone walls.
          float inset=min(seaPoint.x-dryDock.x,dryDock.y-seaPoint.x);
          if(inset>0.) {
            opacity*=1.-smoothstep(0.,1.5,inset)*(1.-smoothstep(1.,5.,below));
            if(opacity<=0.) discard;
          }
          gl_FragColor=vec4(lagoonWater(seaPoint),opacity);
          #include <colorspace_fragment>
        }
      `
    });
    Object.assign(material.uniforms,this);
    const top=Math.max(this.banks.value.z,this.banks.value.w)+1;
    const mesh=new T.Mesh(new T.PlaneGeometry(WIDTH+4,top+1),material);
    mesh.position.set(WIDTH/2,(top-1)/2,.79);
    return mesh;
  }

  bind(material:T.MeshBasicMaterial) {
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this);
      shader.vertexShader='varying vec2 seaPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        seaPoint=projectSea((modelMatrix*vec4(position,1.)).xyz);
      `);
      shader.vertexShader=projection+shader.vertexShader;
      shader.fragmentShader=`
        varying vec2 seaPoint;
        ${lagoonShader}
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        if (seaPoint.y < seaView.z) {
          diffuseColor.rgb=lagoonWater(seaPoint);
        } else {
          #include <map_fragment>
          if (dusk) {
            float sunset=1.-smoothstep(0.,seaView.y*.22,seaPoint.y-seaView.z);
            diffuseColor.rgb=diffuseColor.rgb*vec3(.6,.24,.46)+vec3(.43,.066,.03)*sunset;
          }
          if (rainMix>0.) diffuseColor.rgb=stormTint(diffuseColor.rgb);
        }
      `);
    };
  }
}

const projection=/* glsl */`
  vec2 projectSea(vec3 point) {return point.xy-vec2(0.,point.z*${TILT});}
`;

export const lagoonShader=/* glsl */`
  ${projection}
  uniform bool dusk;
  uniform vec3 seaView;
  uniform sampler2D seaMap;
  uniform float seaTime;
  uniform bool marsh;
  uniform float monsoonLight,rainMix;
  vec3 stormTint(vec3 rgb) {
    float lightness=dot(rgb,vec3(.24,.62,.14));
    vec3 storm=vec3(.005,.019,.04)+rgb*vec3(.046,.108,.13)
      +lightness*vec3(.035,.081,.155)+max(0.,monsoonLight)*(lightness+.045)*vec3(.26,.41,.58);
    return mix(rgb,storm,rainMix);
  }
  // Draw small expanding rain rings in projected water coordinates so
  // the sky reflection and the near edge agree while jumping or diving.
  float rainRings(vec2 p) {
    vec2 grid=p/vec2(23.,10.);
    vec2 cell=floor(grid);
    float seed=fract(sin(dot(cell,vec2(17.31,23.13)))*4153.18);
    float age=fract(seaTime*.86+seed);
    vec2 offset=fract(grid)-.5+.25*sin(vec2(31.,46.)*seed+floor(seaTime*.86+seed));
    float ring=abs(length(offset)-age*.61);
    return (1.-smoothstep(.025,.083,ring))*(1.-smoothstep(.12,.6,age));
  }
  uniform float shoreUV;
  uniform vec4 banks;
  float nearEdge(float x) {return mix(banks.z,banks.w,smoothstep(banks.x,banks.y,x));}
  vec3 lagoonSurface(vec2 point,float edge,float below) {
    float depth=clamp((point.y-edge)/max(.01,seaView.z-edge),0.,1.);
    // Continue through the near edge in world pixels. Reflect the painted
    // water back into the foreground instead of clamping to its last texel.
    float nearRows=below*16.;
    vec2 uv=vec2(.5+(point.x-seaView.x)/seaView.y,(depth+nearRows/152.)*shoreUV);
    vec3 reflection=texture2D(seaMap,uv).rgb;
    // The entire wave field expands on a jump. Nearby ripples follow the
    // beach while distant ripples follow the slower scrolling panorama.
    float row=floor(depth*76.-nearRows);
    float x=floor((point.x-depth*(seaView.x-32.))*22.);
    float wave=sin(x*.19+row*2.7+seaTime*2.3)+sin(x*.061-row*1.1-seaTime*1.4);
    float crest=sin(x*.095+row*4.22+sin(row)*3.+seaTime*1.8);
    vec3 water;
    if (marsh) {
      water=mix(vec3(.012,.29,.12),reflection,.42+.58*smoothstep(.0,.75,depth));
      water+=vec3(.003,.022,.009)*floor(wave*1.35)*(1.-depth);
      float glimmer=smoothstep(1.7,2.7,wave+crest)*(1.-smoothstep(.15,.88,depth));
      water=mix(water,vec3(.44,.89,.38),glimmer*.58);
    } else {
      water=mix(vec3(.002,.68,.67),reflection,.48+.52*smoothstep(0.,.84,depth));
      water+=vec3(.0,.053,.05)*floor(wave*1.45)*(1.-depth);
      float shine=smoothstep(1.48,2.4,wave+crest)*(1.-smoothstep(.38,1.,depth));
      water=mix(water,vec3(.82,1.,1.),shine);
    }
    if(rainMix>0.) {
      water=stormTint(water);
      water+=vec3(.09,.24,.25)*rainRings(floor(point*22.))*(1.-depth)*rainMix;
    }
    return water;
  }

  // The backdrop, the playable surface and the submerged face meet in
  // projected space. Keep the top ripples intact, then let refracted light
  // take over so silhouettes remain legible down in the channel.
  vec3 lagoonDay(vec2 point) {
    float edge=nearEdge(point.x);
    float below=max(0.,edge-point.y);
    if(below<=.22) return lagoonSurface(point,edge,below);
    vec2 p=floor(point*22.)/22.;
    float ray=floor((p.x+below*.17)*5.)*.2;
    float light=sin(ray*3.5+sin(ray*1.7+seaTime*1.4))+sin(ray*5.2-seaTime*.8);
    float shaft=floor(max(0.,light+.45)*3.)/7.;
    float clarity=1.-smoothstep(.2,5.5,below);
    vec3 deep=marsh ? vec3(.002,.032,.024) : vec3(.002,.045,.133);
    vec3 shallow=marsh ? vec3(.008,.20,.085) : vec3(.001,.46,.54);
    vec3 body=mix(deep,shallow,clarity);
    body+=shaft*(.24+clarity)*(marsh ? vec3(.012,.063,.018) : vec3(.003,.12,.12));
    if(rainMix>0.) body=mix(body,stormTint(body),.76);
    if(below>=2.7) return body;
    float fade=smoothstep(.22,2.7,below);
    return mix(lagoonSurface(point,edge,below),body,fade);
  }
  vec3 lagoonWater(vec2 point) {
    vec3 day=lagoonDay(point);
    return dusk ? day*vec3(.87,.29,.55)+vec3(.53,.072,.022)*day.g*day.g : day;
  }
`;

// One small pixel canvas for the whole breach, including spray. Clip the
// swimmer at the local surface so the nose emerges first and the tail last.
export function dolphins(root:T.Group,sea:Lagoon) {
  const ink:Record<string,string>={k:'#092e59',b:'#145586',s:'#419ccc',l:'#82d9e7',w:'#e5ffff'};
  function sprite(rows:string[]) {
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(...rows.map(r=>r.length));canvas.height=rows.length;
    const brush=canvas.getContext('2d')!;
    rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
      if(ch!=='.') {brush.fillStyle=ink[ch];brush.fillRect(x,y,1,1);}
    }));
    return canvas;
  }
  const body=sprite([
    '........kkk','.........kbkk','.........kbssk','.........kbbssk',
    '.......kkkbbssslllllk','.....kkbsllllssssssslkk','....kbslsssssbbbbbbbsslk',
    '...kbssbbbbbbbbbbbbkbbsk','..kbsbbbbbbssssssssssslkkkkkk',
    '.kbbbkklsssssllwwwwwwwwsssbk','kbbbk..kllwssbbkwwwwwwwkkk',
    'kkk.....kkkwwkbbkkwwkkk','............kkkbbkkk','................kkk'
  ]);
  const flukes=sprite(['k.......kk','kbk....ksk','kbbkkkkssk','.kbsssbk','..kbkbk','..kk.k']);
  const sheet=document.createElement('canvas');
  sheet.width=168;sheet.height=52;
  const ctx=sheet.getContext('2d')!;
  ctx.imageSmoothingEnabled=false;
  const line=48;
  const map=new T.CanvasTexture(sheet);
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(sheet.width/22,sheet.height/22),
    new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide}));
  mesh.visible=false;
  root.add(mesh);

  function splash(x:number,t:number) {
    if(t<0 || t>1) return;
    for(let i=0;i<13;i++) {
      const dx=(i-6)*2*t;
      const dy=4*t*(1-t)*(3+noise(i,5)*9);
      ctx.fillStyle=i%3 ? ink.w : ink.l;
      ctx.fillRect(Math.round(x+dx),line-Math.round(dy),1,2);
    }
    ctx.fillStyle=t<.6 ? ink.w : ink.l;
    for(const side of [-1,1]) ctx.fillRect(Math.round(x+side*15*t)-3,line,6,1);
  }
  function leap(t:number,height:number,shift:number) {
    const start=54+shift,range=80;
    if(t>-.16 && t<1.16) {
      ctx.save();
      ctx.beginPath();ctx.rect(0,0,sheet.width,line);ctx.clip();
      ctx.translate(Math.round(start+range*t),line-Math.round(4*height*t*(1-t)));
      ctx.rotate(Math.atan2(4*height*(2*t-1),range));
      ctx.translate(-13,-8);
      ctx.save();
      ctx.translate(1,10);
      ctx.rotate(.55*Math.sin(10*t));
      ctx.drawImage(flukes,-8,-2);
      ctx.restore();
      ctx.drawImage(body,0,0);
      ctx.restore();
    }
    splash(start,(t+.05)*2.5);
    splash(start+range,(t-.94)*2.2);
  }
  let next:number|undefined,start=0,lastFrame=-1,offset=0,pass=0;
  return (time:number,cx:number,hw:number)=>{
    next??=time+2;
    const {x:skyX,z:horizon}=sea.seaView.value;
    if(time>=next) {
      pass++;
      start=time;
      next=time+8+noise(pass,5)*7;
      mesh.scale.x=pass%2 ? 1 : -1;
      offset=cx-skyX+mesh.scale.x*Math.min(hw*.34,5);
      lastFrame=-1;
    }
    const frame=Math.floor((time-start)*24);
    const pair=pass%3===2;
    mesh.visible=pass>0 && frame<(pair ? 48 : 40);
    if(!mesh.visible) return;
    const depth=pair ? .75 : .82;
    const surface=WATER_EDGE+(horizon-WATER_EDGE)*depth;
    const z=-8;
    mesh.position.set(snapPixel(skyX+offset),snapPixel(surface)+(line-sheet.height/2)/22+z*TILT,z);
    if(frame===lastFrame) return;
    lastFrame=frame;
    ctx.clearRect(0,0,sheet.width,sheet.height);
    const t=frame/24-.16;
    leap(t,24+Math.round(7*noise(pass,2)),0);
    if(pair) leap(t-.32,20,-21);
    map.needsUpdate=true;
  };
}

// The pool is opaque. Draw the submerged timber just inside the front
// terrain cutaway, behind the miner and the translucent water tint.
export function submergedPile(height=6) {
  const sheet=document.createElement('canvas');
  sheet.width=24;sheet.height=height*22;
  const ctx=sheet.getContext('2d')!;
  function stripe(x:number,y:number,w:number,h:number,color:string) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  stripe(5,0,14,sheet.height,'#082944');
  stripe(6,0,10,sheet.height,'#123b53');
  stripe(7,0,5,sheet.height,'#225569');
  stripe(7,0,1,63,'#468287');
  for(let y=5;y<sheet.height;y+=36) {
    stripe(3,y,18,6,'#09223f');
    stripe(5,y+1,13,1,'#55878c');
    stripe(5,y+3,11,1,'#355d73');
    stripe(10,y+8,1,11,'#12304d');stripe(14,y+16,1,15,'#09223f');
  }
  stripe(0,0,24,2,'#174057');
  stripe(4,2,16,1,'#1d6773');
  const map=new T.CanvasTexture(sheet);
  map.magFilter=map.minFilter=T.NearestFilter;
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;
  const pile=new T.Mesh(new T.PlaneGeometry(sheet.width/22,height),
    new T.MeshBasicMaterial({map,transparent:true,opacity:.63,depthWrite:false,alphaTest:.1}));
  pile.position.z=LIQUID_FRONT+.03;
  return pile;
}

// Split leaves frame only the lower corners and dip out of view on jumps.
export function palmFronds(root:T.Group) {
  const fronds=[-1,1].map(side=>{
    const sheet=document.createElement('canvas');
    sheet.width=96;sheet.height=76;
    const ctx=sheet.getContext('2d')!;
    const dot=(x:number,y:number,color:string,size=1)=>{
      ctx.fillStyle=color;
      ctx.fillRect(Math.round(x),sheet.height-Math.round(y)-size,size,size);
    };
    function frond(x:number,y:number,length:number,rise:number,arc:number,light:boolean) {
      const ink=light ? ['#071c32','#0c3b42','#116250','#409060'] : ['#04142b','#082737','#0d4246','#176256'];
      for(let i=0;i<length;i++){
        const t=i/length,u=x+i,v=y+rise*t+arc*4*t*(1-t);
        const spread=Math.sin(Math.PI*t)**.68;
        const segment=(i+3)%10;
        const width=spread*(segment===0 ? 2 : 10+segment*.61);
        for(let j=0;j<width;j++) {
          const dx=j*(.34+.85*t);
          dot(u+dx,v-j*1.45,ink[j>width*.83 ? 0 : segment<3 ? 2 : 1],2);
          dot(u+dx*.61,v+j*.74,ink[j>width*.83 ? 3 : 2],2);
        }
      }
      for(let i=0;i<length;i++){
        const t=i/length;
        dot(x+i,y+rise*t+arc*4*t*(1-t),ink[0],t<.64 ? 2 : 1);
      }
    }
    frond(-6,5,side<0 ? 38 : 28,side<0 ? 59 : 52,4,false);
    frond(-3,4,side<0 ? 73 : 64,26,15,true);
    frond(-5,-1,83,4,13,false);
    const map=new T.CanvasTexture(sheet);
    map.magFilter=map.minFilter=T.NearestFilter;
    map.colorSpace=T.SRGBColorSpace;
    map.generateMipmaps=false;
    const mesh=new T.Mesh(new T.PlaneGeometry(sheet.width/22,sheet.height/22),new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide}));
    mesh.scale.x=-side;
    root.add(mesh);
    return {side,mesh};
  });
  return (cx:number,cy:number,hw:number,hh:number,time:number)=>{
    for(const {side,mesh} of fronds) {
      const z=4;
      const inset=Math.min(hw*.21,2.7)+.63*Math.sin(cx*.45+side*2);
      const lift=.56*Math.sin(cx*.35+side)-Math.max(0,cy-28)*.48+.08*Math.sin(time*1.35+side);
      mesh.position.set(cx+side*(hw-snapPixel(inset-48/22)),cy-hh+snapPixel(33/22+lift)+z/7,z);
    }
  };
}
