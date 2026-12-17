import * as T from 'three';
import { LAGOON_Y } from './environments.ts';
import { CAMERA_DISTANCE, CAMERA_LIFT, snapPixel } from './render-scale.ts';
import { LIQUID_FRONT } from './art.ts';

// island.png is 941 pixels tall. The first open-water row below the
// waterfall spray is the far end of the lagoon, measured from the top.
const SEA_UV=1-545/941;
const TILT=CAMERA_LIFT/CAMERA_DISTANCE;
export const WATER_EDGE=LAGOON_Y-LIQUID_FRONT*TILT;

export function islandCenterY(cy:number,offset:number,height:number) {
  // Leave enough surface to see past the rear of the pool while diving.
  const minimum=WATER_EDGE+.58+height*(.5-SEA_UV);
  return snapPixel(Math.max(cy+offset,minimum));
}

export class Lagoon {
  readonly seaView={value:new T.Vector3()};
  readonly seaMap={value:null as T.Texture|null};
  readonly seaTime={value:0};

  update(time:number,cx:number,cy:number,width:number,height:number) {
    // Use the final snapped panorama transform for both materials. The
    // horizon moves with the island and the near edge stays in world space.
    this.seaView.value.set(cx,width,cy+height*(SEA_UV-.5));
    this.seaTime.value=Math.floor(time*9)/9;
  }

  bind(material:T.MeshBasicMaterial) {
    this.seaMap.value=material.map;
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
          // Only visible in fresh excavations, until the rising water covers the spill.
          diffuseColor.rgb=seaPoint.y < SEA_EDGE ? seaSpill(seaPoint) : lagoonSurface(seaPoint);
        } else {
          #include <map_fragment>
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
  uniform vec3 seaView;
  uniform sampler2D seaMap;
  uniform float seaTime;
  const float SEA_EDGE=${WATER_EDGE};
  vec3 seaSpill(vec2 point) {
    vec2 p=floor(point*22.);
    float fall=SEA_EDGE-point.y;
    float stream=sin(p.x*3.79)+sin(p.x*.45);
    float foam=sin(p.y*.54+seaTime*9.+stream*4.);
    vec3 sheet=mix(vec3(.002,.25,.37),vec3(.002,.59,.65),step(.12,stream));
    if (foam>.76 && stream>.37) sheet=vec3(.24,.91,.94);
    return mix(sheet,vec3(.004,.07,.14),smoothstep(.0,4.,fall));
  }
  vec3 lagoonSurface(vec2 point) {
    float depth=clamp((point.y-SEA_EDGE)/(seaView.z-SEA_EDGE),0.,1.);
    vec2 uv=vec2(.5+(point.x-seaView.x)/seaView.y,depth*${SEA_UV});
    vec3 reflection=texture2D(seaMap,uv).rgb;
    // The entire wave field expands on a jump. Nearby ripples follow the
    // beach while distant ripples follow the slower scrolling panorama.
    float row=floor(depth*76.);
    float x=floor((point.x-depth*(seaView.x-32.))*22.);
    float wave=sin(x*.19+row*2.7+seaTime*2.3)+sin(x*.061-row*1.1-seaTime*1.4);
    float crest=sin(x*.095+row*4.22+sin(row)*3.+seaTime*1.8);
    vec3 water=mix(vec3(.002,.68,.67),reflection,.48+.52*smoothstep(0.,.84,depth));
    water+=vec3(.0,.053,.05)*floor(wave*1.45)*(1.-depth);
    float shine=smoothstep(1.48,2.4,wave+crest)*(1.-smoothstep(.38,1.,depth));
    return mix(water,vec3(.82,1.,1.),shine);
  }
`;

// The pool is opaque. Draw the submerged timber just inside the front
// terrain cutaway, behind the miner and the translucent water tint.
export function submergedPile() {
  const sheet=document.createElement('canvas');
  sheet.width=24;sheet.height=6*22;
  const ctx=sheet.getContext('2d')!;
  function stripe(x:number,y:number,w:number,h:number,color:string) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  stripe(8,0,8,sheet.height,'#082944');
  stripe(9,0,4,sheet.height,'#225569');
  stripe(9,0,1,63,'#468287');
  for(let y=5;y<sheet.height;y+=36) {
    stripe(7,y,10,5,'#09223f');
    stripe(8,y,8,1,'#55878c');
    stripe(8,y+2,6,1,'#355d73');
    stripe(11,y+8,1,11,'#12304d');
  }
  stripe(0,0,24,2,'#174057');
  stripe(4,2,16,1,'#1d6773');
  const map=new T.CanvasTexture(sheet);
  map.magFilter=map.minFilter=T.NearestFilter;
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;
  const pile=new T.Mesh(new T.PlaneGeometry(sheet.width/22,6),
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
  return (cx:number,cy:number,hw:number,hh:number)=>{
    for(const {side,mesh} of fronds) {
      const z=4;
      const inset=Math.min(hw*.21,2.7)+.63*Math.sin(cx*.45+side*2);
      const lift=.56*Math.sin(cx*.35+side)-Math.max(0,cy-28)*.48;
      mesh.position.set(cx+side*(hw-snapPixel(inset-48/22)),cy-hh+snapPixel(33/22+lift)+z/7,z);
    }
  };
}
