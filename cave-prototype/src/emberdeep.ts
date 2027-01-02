import {flameSprite,flicker,sharedFireMap} from './fire-art.ts';
import type {LightField} from './light-field.ts';
import {worldScenery} from './open-world-art.ts';
import {requirements,type heroRoster} from './hero-roster.ts';
import {keep,citadel} from './open-world.ts';
import {depth as worldDepth} from './world-depth.ts';
import type {AuthoredLevel} from './game.ts';
import * as T from 'three';
import { ART_PIXELS, CAMERA_DISTANCE, CAMERA_LIFT, snapPixel as snap } from './render-scale.ts';
import { glow, noise, PACKED_SNOW_FRONT, ROCK_FRONT, type miner } from './art.ts';
import { COTTAGE_X, SURFACE_Y, emberSceneFor, type EmberScene, type StoryChapter } from './story.ts';
import {portalEffect} from './portal-effect.ts';
import type { FluidPatch } from './fluid-surface.ts';
import { HEIGHT, WIDTH, Material } from './generator.ts';
import { trails, type Environment } from './environments.ts';
import {alpineArt} from './alpine-art.ts';
import {hangingDrift} from './alpine-pass.ts';
import {caveTrialArt} from './cave-trial-art.ts';
import {trailMarkers} from './woodland-art.ts';
import type {Zipline} from './woodlands.ts';
import { stormParticles, stormSky, sandstormSky } from './storm-art.ts';
import type { Weather } from './weather.ts';
import { trailScenery } from './trail-art.ts';
import { dolphins, type Lagoon } from './lagoon.ts';
import {alignActorSprites,pixelMap,pixels,recolor,spriteMap} from './pixel-sheet.ts';
import {abilityPixels,handPixels,toolPixels} from './pickup-pixels.ts';
import { climbingMiner } from './climber.ts';
import {heatSuit,heatColors,radSuit,radColors,mantleArt,gravityBoot,airTank,regulator,diveMask,baseArmour,type HeroArmour} from './hero-armour.ts';
import type { IdlePose } from './idle-animation.ts';
import {bootFrame,gravitySteps,travelArt,travelGrip,type TravelPose} from './travel-art.ts';

const art:Record<string,T.Texture>={};

export function mineBackdrop(){return {valley:art.start.clone(),cottage:art.cottage,basalt:art.basalt.clone(),earth:art.earth as T.DataTexture};}

function trailUrl(environment:Environment) {
  return new URL(`./assets/emberdeep/${environment}.png`,import.meta.url);
}

export async function loadEmberArt(environment?:Environment) {
  const loader=new T.TextureLoader();
  const urls:Record<string,URL>={
    basalt:new URL('./assets/emberdeep/basalt.png',import.meta.url),
    start:new URL('./assets/emberdeep/valley.png',import.meta.url),
    cottage:new URL('./assets/emberdeep/cottage.png',import.meta.url),
    snow:new URL('./assets/emberdeep/summit.png',import.meta.url),
    spruce:new URL('./assets/emberdeep/spruce.png',import.meta.url),
    cave:new URL('./assets/emberdeep/fortress.png',import.meta.url),
    gate:new URL('./assets/emberdeep/gate.png',import.meta.url)
  };
  if(environment) urls[environment]=trailUrl(environment);
  const scenery=Object.entries(urls).map(async ([name,url])=>{
    art[name]=pixelMap(await loader.loadAsync(url.href));
  });
  await Promise.all(scenery);
  art.basalt.wrapS=art.basalt.wrapT=T.RepeatWrapping;
  art.earth=packedEarth();
  pixelHud();
}

// Bake a seamless relief once. Broad sediment pockets overlap smaller clods,
// with a lit upper edge and a shadow underneath each raised patch.
function packedEarth() {
  const size=256,relief=new Float32Array(size*size);
  const mask=size-1;
  const index=(x:number,y:number)=>(y&mask)*size+(x&mask);
  let seed=1;
  function scatter(count:number,radius:number,stretch:number,weight:number) {
    for(let i=0;i<count;i++,seed++){
      const x=noise(seed,1)*size,y=noise(seed,2)*size;
      const h=radius*(.5+noise(seed,3)*.65),w=h*stretch;
      const slope=(noise(seed,4)-.5)*.8,amount=weight*(noise(seed,5)-.5);
      for(let u=Math.floor(-w);u<=w;u++) for(let v=Math.floor(-h);v<=h;v++){
        const d=1-(u/w)**2-(v/h)**2;
        if(d>0) relief[index(Math.floor(x+u),Math.floor(y+v+u*slope))]+=amount*d;
      }
    }
  }
  scatter(130,14,2,.52);
  scatter(1450,5,1.35,.73);
  scatter(6200,2,1.15,.56);
  const shades=[0x431d25,0x60262a,0x80332b,0xa1462a,0xbd5c32,0xd97a40,0xf5a559];
  const pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=index(x,y),light=relief[index(x,y-1)]-relief[index(x,y+1)];
    const tone=3.45+relief[i]*3.2+light*4.5+(noise(x,y)-.5)*.85;
    const color=shades[T.MathUtils.clamp(Math.floor(tone),0,shades.length-1)];
    pixels[i*4]=color>>16;pixels[i*4+1]=color>>8;pixels[i*4+2]=color;pixels[i*4+3]=255;
  }
  const map=pixelMap(new T.DataTexture(pixels,size,size));
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.needsUpdate=true;
  return map;
}

function plane(map:T.Texture,w:number,h:number,x:number,y:number,z:number) {
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map,side:T.DoubleSide,alphaTest:.5
  }));
  mesh.position.set(x,y,z);
  return mesh;
}

const terrainFunctions=/* glsl */`
  // Sample a broken rock outline across chunk boundaries, in whole art pixels.
  float fracture(float x,float seed) {
    float a=floor(x);
    return mix(grain(vec2(a,seed)),grain(vec2(a+1.,seed)),fract(x));
  }

  vec3 deepRock(sampler2D basalt,vec2 p,float edge,float grit) {
    // Plum slate with copper glints, cooled to violet under the snow.
    vec2 cleft=terrainDetail>0 ? vec2(fracture(p.y/16.,9.),fracture(p.x/19.,11.))-.5 : vec2(0.);
    vec3 plate=texture2D(basalt,(vec2(p.x-.32*p.y,p.y)+cleft*8.)/vec2(157.,104.)).rgb;
    float relief=dot(plate,vec3(.55,.35,.10));
    vec3 facet=winter ? vec3(.45,.39,.95) : vec3(.61,.235,.51);
    vec3 glint=winter ? vec3(.49,.57,.91) : vec3(.82,.31,.14);
    vec3 color=vec3(.006,.002,.011)+relief*facet;
    color+=glint*max(0.,plate.r-.29)*(terrainDetail==2 ? .28+.55*fracture((p.x+p.y)/34.,17.) : .55);
    if(edge>=3.){
      // Follow each exposed side continuously across tile and chunk seams.
      bool rear=rock.z<0.;
      float span=rear ? 6. : 3.;
      float depth=(edge-3.)*span;
      // Measure from the original contour so every pixel in a chip shares
      // its silhouette, including where a sloped floor meets a flat one.
      float s=p.x+.35*(rock.y*22.-depth);
      float shape=fracture(s/14.,21.)+.52*fracture(s/6.,15.)+.18*fracture(s/3.,8.);
      float lip=floor(clamp((shape-.45)*1.3,0.,1.)*(span-1.))-floor(depth);
      if(lip<0.) discard;
      if(rear) color=mix(color,glint,.055);
      if(lip<1.) color=mix(color,glint,(rear ? .13 : .39)*(.35+.65*grit));
    } else if(edge>.1){
      float chip=grain(floor(p/vec2(4.,2.)));
      float highlight=edge>1.5 ? .32+.54*chip : .04+.12*chip;
      color=mix(color,glint,highlight*(.7+.3*grit));
    }
    return color;
  }

  vec3 weatheredRock(sampler2D basalt,vec2 p,float dust) {
    // Break the tall columns into smaller, worn fragments. Use the same
    // sediment grain as the adjacent soil to chip the edges and dull the shine.
    vec2 wear=terrainDetail==2 ? vec2(fracture(p.y/13.,5.),fracture(p.x/11.,7.))-.5 : vec2(0.);
    vec2 uv=vec2(p.x+.32*p.y,p.y)+wear*8.+(dust-.35)*3.;
    vec3 chips=texture2D(basalt,uv/vec2(135.,94.)).rgb;
    float relief=dot(chips,vec3(.55,.35,.10));
    float tone=clamp(relief*4.2+dust*.5,0.,1.);
    vec3 shadow=vec3(.01,.009,.023);
    vec3 body=vec3(.114,.064,.092);
    vec3 light=vec3(.28,.136,.10);
    vec3 color=mix(shadow,body,min(1.,tone*1.65));
    color=mix(color,light,smoothstep(.57,1.,tone));
    return winter ? color*vec3(.62,.95,1.58) : color;
  }

  vec3 foundation(vec2 p,float lum,float grit){
    vec2 brick=p/vec2(21.,10.);
    brick.x+=floor(brick.y)*.5;
    vec2 b=fract(brick);
    float seam=min(min(b.x,1.-b.x),min(b.y,1.-b.y)*.48);
    vec3 color=seam<.048 ? vec3(.039,.015,.029) :
      vec3(.31,.17,.13)*(.42+grain(floor(brick))*.49+lum+grit*.14);
    if(b.x<.11 || b.y<.21) color*=.55;
    if(b.y>.86 && b.x>.05) color+=vec3(.21,.125,.061);
    return color;
  }

  // One split forks across the mortar, with chipped, warm-lit lips.
  // Work in terrain pixels so each fracture stays put as adjacent tiles break.
  vec3 crackedMasonry(vec3 brick,vec2 q,float grit){
    vec2 warp=floor((vec2(fracture(q.y/7.,5.),fracture(q.x/6.,12.))-.5)*10.
                   +(vec2(fracture(q.y/3.,17.),fracture(q.x/2.,24.))-.5)*3.);
    vec2 v=q+warp;
    float d=abs(v.x-14.-v.y*.52);
    if(v.x<32.) d=min(d,abs(v.y-59.+v.x*.84));
    if(v.x>23.) d=min(d,abs(v.y-13.-v.x*.33));
    if(v.y<30.) d=min(d,abs(v.x-55.+v.y*.42));
    if(d<1.2) return vec3(.006,.002,.009);
    if(d<2.1 && grit>.19) return brick+vec3(.30,.105,.045)*(.45+grit*.6);
    return brick;
  }

  vec3 planks(vec2 p,float edge){
    // The top projects to seven pixels. Run the grain along the ledge
    // instead of wrapping the front boards and their nail heads over it.
    if(edge>0. && edge<1.5){
      float depth=floor((${ROCK_FRONT}-rock.z)*${ART_PIXELS*CAMERA_LIFT/CAMERA_DISTANCE});
      float strip=mod(depth,4.);
      float joint=mod(p.x+step(4.,depth)*31.,66.);
      float streak=grain(vec2(floor((p.x+depth*7.)/8.),depth));
      vec3 cap=mix(vec3(.31,.089,.03),vec3(.73,.309,.107),streak);
      if(strip==3. || joint==0.)cap*=.38;
      else if(strip==0. || joint==1.)cap+=vec3(.19,.109,.047);
      return cap*mix(.68,1.,edge);
    }
    if(edge>1.5)return mix(vec3(.51,.155,.038),vec3(.97,.49,.136),grain(floor(p/3.)));
    // Two boards per tile. The end joints alternate along the grain.
    float row=floor(p.y/11.);
    float x=p.x+floor(grain(vec2(row,5.))*59.);
    vec2 uv=mod(vec2(x,p.y),vec2(66.,11.));
    float tone=grain(vec2(floor(x/66.),row));
    vec3 seam=vec3(.022,.005,.014);
    if(uv.x==0. || uv.y==0.)return seam;
    vec3 board=mix(vec3(.21,.045,.026),vec3(.43,.12,.046),tone);
    // Split fibres bend round a knot. Keep the shading in long pixel clusters.
    vec2 knot=uv-vec2(17.+floor(31.*tone),5.);
    float ring=abs(knot.x)*.4+abs(knot.y);
    float warp=step(.58,tone)*max(0.,3.-abs(knot.x)*.19)*sign(knot.y);
    float line=p.y-trunc(warp)+floor(1.25*sin(uv.x*.14+tone*8.));
    float fiber=grain(vec2(floor((p.x+line*5.)/12.),line));
    board*=fiber<.16 ? .56 : fiber>.77 ? 1.32 : .95;
    if(tone>.58 && ring<3.2)board*=ring<1.3 ? .23 : ring<2.3 ? 1.44 : .54;
    // Catch the light along the upper bevel and shade the lower edge.
    if(uv.y==1. || uv.x==65.)board=mix(seam,board,.22);
    else if(uv.y==2. || uv.x==64.)board*=.61;
    else if(uv.y==10. || uv.x==1.)board+=vec3(.31,.15,.046)*(.6+fiber*.6);
    else if(uv.y==9.)board*=1.29;
    vec2 nail=vec2(min(abs(uv.x-4.),abs(uv.x-62.)),uv.y-6.);
    if(nail.x+abs(nail.y)<=1.)board=nail.y==0. && nail.x==0. ? vec3(.78,.45,.18) : seam;
    if(edge<0.)board*=.34;
    return board;
  }
`;

// The material masks come from the diggable contour mesh. Anchor the pixel
// clusters in world space so opening the dam never moves the surrounding stone.
export function emberdeepRock(damDemo:boolean,detail={value:2}) {
  const material=new T.MeshBasicMaterial({map:art.basalt,side:T.DoubleSide});
  const tint={value:new T.Vector3(1,1,1)},castle={value:false},woodland={value:false};
  const connected={value:false};
  const keepFires={value:false};
  const crackedWall={value:new T.Vector4()};
  const winter={value:false},portal={value:new T.Vector2(-100,-100)};
  const jungle={value:false};
  material.onBeforeCompile=shader=>{
    shader.uniforms.terrainDetail=detail;
    shader.uniforms.winter=winter;
    shader.uniforms.trailTint=tint;
    shader.uniforms.castle=castle;
    shader.uniforms.connected=connected;
    shader.uniforms.keepFires=keepFires;
    shader.uniforms.crackedWall=crackedWall;
    shader.uniforms.woodland=woodland;
    shader.uniforms.jungle=jungle;
    shader.uniforms.earth={value:art.earth};
    shader.uniforms.portal=portal;
    const varyings='varying vec4 deposit,ore,soilMask,climate; varying vec3 rock;\n';
    shader.vertexShader=varyings+'attribute vec4 deposits,minerals,ground,weather;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      deposit=deposits;
      ore=minerals;
      soilMask=ground;
      climate=weather;
      rock=position;
      // Move packed snow along the camera ray, keeping the projected contour
      // and the texture coordinates identical to the surrounding rock.
      if(position.z==${PACKED_SNOW_FRONT}) {
        transformed.y+=${(PACKED_SNOW_FRONT-ROCK_FRONT)*CAMERA_LIFT/CAMERA_DISTANCE};
        rock.z=${ROCK_FRONT};
      }
    `);
    shader.fragmentShader=varyings+`
      uniform int terrainDetail;
      uniform bool winter;
      uniform bool castle;
      uniform bool connected;
      uniform bool keepFires;
      uniform vec4 crackedWall;
      uniform bool woodland;
      uniform bool jungle;
      uniform vec3 trailTint;
      uniform sampler2D earth;
      uniform vec2 portal;
      float grain(vec2 p) { return fract(sin(dot(p,vec2(57.13,71.67)))*1782.6); }
      ${terrainFunctions}
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=floor((rock.xy+vec2(.08,.33)*(.65-rock.z))*22.);
      float grit=grain(p);
      float edge=ore.z;
      float lip=0.;
      // Use one contour across all strata. Sample from the original wall,
      // so the outline stays put when water moves or a chunk is rebuilt.
      bool wall=edge>=5.;
      if(wall){
        float s=p.y+.35*floor(rock.x+.5)*22.;
        float shape=fracture(s/19.,21.)+.67*fracture(s/7.,15.)+.31*fracture(s/3.,8.);
        lip=floor(clamp((shape-.53)*7.5,0.,7.))-floor((edge-5.)*8.);
        if(lip<0.) discard;
        edge=0.;
      }
      if(edge<=-2.){
        float depth=(-edge-2.)*11.;
        float roofY=rock.y*22.+depth;
        float fall=fracture((p.x+.41*roofY)/19.,3.)+.55*fracture((p.x-.23*roofY)/7.,7.)
                  +.16*fracture((p.x+.35*roofY)/3.,2.);
        lip=floor(clamp(fall*10.-3.,0.,10.))-floor(depth);
        if(lip<0.) discard;
      }

      vec3 slab=texture2D(map,p/211.).rgb;
      float lum=dot(slab,vec3(.55,.35,.10));
      // Leave pure materials intact. Feather mixed cells along uneven veins,
      // including on the exposed faces and lips rebuilt after digging.
      vec4 minerals=vec4(ore.xy,ore.w,soilMask.w); // clay, obsidian, sand, bedrock
      vec4 cover=vec4(soilMask.xyz,0.);
      vec4 surface=climate;
      cover.w=max(0.,1.-dot(minerals+cover+surface,vec4(1.))); // stone
      if(dot(minerals,minerals)+dot(cover,cover)+dot(surface,surface)<.9999){
        float shift=(fracture((p.x+.41*p.y)/7.,floor((p.y-.34*p.x)/4.))-.5)*.30
                   +(grit-.5)*.10+clamp(lum-.08,-.08,.08);
        minerals=smoothstep(.04,.96,minerals+shift*vec4(1.,-.7,.8,-1.)*step(.001,minerals));
        cover=smoothstep(.04,.96,cover+shift*vec4(.7,1.,-.3,0.)*step(.001,cover));
        surface=smoothstep(.04,.96,surface+shift*vec4(.9,-.6,.1,.7)*step(.001,surface));
        float total=dot(minerals+cover+surface,vec4(1.));
        minerals/=total;cover/=total;surface/=total;
      }

      vec3 stone=vec3(0.);
      if(cover.w+minerals.x+cover.y>0.){
        vec3 soil=terrainDetail==0 && minerals.x+cover.y==0. ? vec3(.35) : texture2D(earth,p/256.).rgb;
        // Clay breaks into warm, compressed layers. Dirt keeps the loose soil grain.
        stone=soil*cover.y*vec3(.68,.77,.88);
        if(minerals.x>0.){
          float layer=mod(p.y+floor(1.7*sin(p.x*.11)+sin(p.x*.25+p.y*.07)),12.);
          float stripe=layer<1. ? .48 : layer<2. ? 1.26 : .91;
          stone+=minerals.x*stripe*(soil*vec3(.72,.49,.43)+vec3(.16,.034,.014));
        }
        if(cover.w>0.){
          vec3 rockColor=weatheredRock(map,p,soil.r);
          ${damDemo ? `
          float heat=exp(-length(rock.xy-clamp(rock.xy,vec2(17.,22.),vec2(25.,25.)))*1.6);
          rockColor+=vec3(.68,.045,.009)*heat*(lum*4.+.16);
          ` : ''}
          stone+=rockColor*cover.w;
        }
      }
      if(minerals.w>0.) stone+=deepRock(map,p,edge,grit)*minerals.w;
      if(minerals.y>0.){
        // Keep obsidian nearly black except for narrow violet reflections.
        vec3 glass=lum<.052 ? vec3(.002,.001,.006) : lum<.125 ? vec3(.011,.005,.028) :
                   lum<.24 ? vec3(.048,.019,.106) : vec3(.21,.105,.39);
        // Obsidian breaks in wide, glassy flakes with short curved edges.
        vec2 flake=vec2(p.x+floor(p.y*.35),p.y);
        float arc=mod(flake.y+floor(5.*sin(flake.x*.16)),21.);
        if(arc<2. && mod(flake.x,39.)<24.)glass+=vec3(.11,.055,.23)*(1.-arc*.55);
        stone+=glass*minerals.y;
      }
      if(minerals.z>0.){
        float drift=mod(p.y+floor(2.4*sin(p.x*.12+p.y*.19)),9.);
        stone+=minerals.z*vec3(.81,.39,.085)*(.77+grit*.28+lum+.16*step(8.,drift));
      }
      if(cover.x>0.){
        float tuft=grain(vec2(floor(p.x/2.),3.));
        vec3 grass=cover.x<.85 ? vec3(.034,.12,.019) : vec3(.18,.36,.017);
        grass*=.53+.67*tuft+.42*grit;
        if(grain(floor(p/vec2(4.,3.)))>.76) grass*=.48;
        stone+=grass*cover.x;
      }
      if(cover.z>0.) {
        vec3 masonry=foundation(p,lum,grit);
        if(jungle) {
          // Oxidised green stone, inlaid gold diamonds and tufts of moss.
          masonry=masonry.r*vec3(.62,.85,.67);
          vec2 repeatCell=mod(p,vec2(22.,44.));
          float diamond=abs(repeatCell.x-11.)+abs(repeatCell.y-12.);
          if(diamond<=6.) masonry=diamond<4. ? vec3(.02,.068,.07) : vec3(.89,.39,.066)*(.6+grit*.4);
          if(repeatCell.y==4. || repeatCell.y==20.) masonry=vec3(.68,.27,.034)*(.57+grit*.43);
          if(edge>1.5 || fracture(p.x/8.,floor(p.y/13.))>.84 && grit>.42)
            masonry=vec3(.28,.42,.032)*(.48+grit*.65);
        }
        stone+=cover.z*masonry;
      }
      if(surface.x>0.){
        float snow=surface.x+.12*grain(vec2(floor(p.x/3.),4.));
        vec3 frost=snow<.62 ? vec3(.063,.13,.43) : snow<.84 ? vec3(.19,.42,.81) : vec3(.56,.79,.99);
        if(rock.z>1.4 || edge>.25) frost=vec3(.85,.96,1.);
        if(grit>.92) frost+=.21;
        stone+=frost*surface.x;
      }
      if(surface.y>0.){
        float streak=fract((p.x+p.y*.85)/29.);
        float gleam=step(.83,streak)*.2+step(.94,streak)*.25;
        vec3 ice=mix(vec3(.004,.084,.35),vec3(.019,.63,.94),surface.y*.92)+gleam+lum*.6;
        if(edge>.2) ice=mix(ice,vec3(.39,.98,1.),.65);
        stone+=ice*surface.y;
      }
      if(surface.z>0.) {
        if(woodland){
          float x=p.x+floor(3.*sin(p.y*.079+p.x*.03)+1.4*sin(p.y*.22+p.x*.068));
          float strand=(p.y+5.*sin(x*.07))/41.;
          float ridge=mix(fracture(x/6.,floor(strand)),fracture(x/6.,floor(strand)+1.),
            smoothstep(.0,1.,fract(strand)))*.68+grit*.17+.15*fracture(x/18.,7.);
          vec3 bark=ridge<.26 ? vec3(.027,.008,.021) : ridge<.43 ? vec3(.096,.022,.024) :
            ridge<.65 ? vec3(.23,.051,.023) : vec3(.42,.12,.028);
          if(mod(x,12.)<1.) bark*=.32;
          if(edge>1.5) bark=mix(bark,vec3(.39,.49,.038),.6);
          stone+=surface.z*bark;
        } else {
          vec3 board=planks(floor(rock.xy*${ART_PIXELS}.),edge);
          if(connected && rock.x<29.5 && rock.y>=${worldDepth+89}. && rock.y<${worldDepth+106}.){
            // Salt-blackened oak on the wreck. Retain the plank grain and nails.
            float value=dot(board,vec3(.23,.66,.11));
            board=value*vec3(.46,.55,.68);
          }
          stone+=surface.z*board;
        }
      }
      if(surface.w>0.){
        float pebble=grain(floor((p+grit)/vec2(4.,3.)));
        stone+=surface.w*vec3(.35,.25,.24)*(.26+pebble*.94)*(.57+grit*.78);
      }
      if(edge>.1){
        vec3 rim=vec3(1.,.34,.04);
        ${damDemo ? 'if(rock.y<=25.1 && rock.x<16.) rim=vec3(.01,.45,.52);' : ''}
        float blend=edge>1.5 ? .52+.45*grit : .05+step(.77,grit)*.23;
        vec3 wornEdge=winter ? vec3(.32,.44,.68) : vec3(.42,.235,.155);
        vec3 tint=minerals.x*rim+cover.w*wornEdge+minerals.y*vec3(.20,.10,.38)
                 +cover.x*vec3(.56,.76,.045)+minerals.z*vec3(1.,.72,.24)+(cover.y+cover.z)*vec3(.56,.32,.14);
        float amount=dot(minerals.xyz+cover.xyz,vec3(1.))+cover.w;
        stone=stone*(1.-blend*amount)+tint*blend;
        if(grit>.91) stone+=vec3(.37,.32,.11)*(amount-.84*cover.w-.9*minerals.y);
      }
      if(edge<=-2.){
        stone*=mix(.32,1.,smoothstep(0.,4.,lip));
        if(lip<1. && grit>.52) stone+=winter ? vec3(.027,.071,.11) : vec3(.07,.013,.007);
      }
      stone*=trailTint;
      if(castle || (connected && rock.x>=${keep.left}. && rock.x<${keep.right}. && rock.y>=${keep.bottom}. && (rock.y<${keep.top+worldDepth}. || (rock.x>=${citadel.left-1}. && rock.x<${citadel.right+1}.)))){
        // A worn gilt course along the walkway, with reflected lava underneath.
        // Continue the wall's regular bond and gold bands over the breakable
        // core. Only surviving terrain faces carry the cracks.
        vec2 local=p-crackedWall.xy;
        bool masonry=crackedWall.z>0. && all(greaterThanEqual(local,vec2(-11.))) && all(lessThan(local,crackedWall.zw+11.));
        if(masonry) {
          minerals.w=1.;
          minerals.x=cover.y=cover.w=0.;
        }
        // Keep authored cracked brick intact. Solid castle walls have a
        // distinct dark block bond, separate from mineable foundation bricks.
        if(minerals.w>.0){
          vec3 blocks=foundation(p,lum,grit);
          if(!masonry)blocks=foundation(vec2(p.x*.72,p.y*.65),lum,grit)*vec3(.72,.68,.85);
          stone=mix(stone,blocks,minerals.w);
        }
        stone*=mix(vec3(.36,.14,.33),vec3(1.23,.92,.89),clamp(minerals.x+cover.y+cover.w,0.,1.))*(.82+lum*1.3);
        float band=mod(p.y,44.);
        if(cover.z+minerals.w>.8 && band<3. && !(connected && rock.y>=${worldDepth+citadel.base-1}.)) stone=mix(stone,vec3(.69,.19,.018),.22+.33*grit);
        // Only actual upward-facing masonry gets a pale coping stone.
        // It follows the collision contour even after the player digs.
        if(connected && rock.y>=${worldDepth+citadel.base-1}. && cover.z>.5 && edge>.1){
          float seam=step(1.5,mod(p.x,17.));
          vec3 coping=edge>1.5 ? vec3(.59,.245,.09) : vec3(.94,.69,.36);
          stone=mix(stone,coping,(.62+.23*seam)*(.88+.12*grit));
        }
        if(masonry && all(greaterThanEqual(local,vec2(0.))) && all(lessThan(local,crackedWall.zw)))
          stone=crackedMasonry(stone,local,grit);
        if(keepFires) {
        ${trails.castle.pools!.map(([left,right,top])=>`
          stone+=vec3(.61,.052,.003)*(.32+grit*.52)*
            exp(-abs(rock.x-clamp(rock.x,${left}.,${right}.))-abs(rock.y-${top}.)*.63);
        `).join('')}
        }
      }
      float magic=exp(-distance(rock.xy,portal)*.95);
      if(deposit.x<0.){
        float chip=grain(floor((p+floor(grit*2.))/vec2(4.,3.)));
        vec3 granite=chip<.18 ? vec3(.064,.034,.048) : chip<.78 ? vec3(.34,.14,.12) : vec3(.6,.35,.28);
        granite=granite*(.71+.4*grit)+lum*.19+step(.96,grit)*.21;
        stone=mix(stone,granite,-deposit.x);
      }
      if(deposit.y<0.){
        // A stepped, violet chevron vein across black glass, visible in low light.
        float fold=abs(mod(p.x+floor(p.y*.18),32.)-16.);
        float vein=mod(p.y+floor(fold*.68)+floor(2.*sin(p.x*.12)),19.);
        vec3 dense=vein<1. ? vec3(.58,.25,1.) : vein<3. ? vec3(.24,.048,.53) :
          vein<7. ? vec3(.072,.012,.16) : vec3(.013,.005,.046);
        dense+=lum*vec3(.18,.08,.28);
        stone=mix(stone,dense,-deposit.y);
      }
      if(deposit.z<0.){
        vec2 cell=floor(p/14.);
        vec2 ray=abs(mod(p,14.)-floor(4.+vec2(grain(cell),grain(cell+2.))*6.));
        float star=dot(ray,vec2(1.))<1.5 || (min(ray.x,ray.y)==0. && max(ray.x,ray.y)<4.) ? 1. : .31*step(.967,grit);
        stone=mix(stone,vec3(.021,.036,.095)+lum*.28+vec3(1.,.66,.105)*star,-deposit.z);
      }
      if(deposit.x>0.){
        float band=fract((p.x+p.y*1.6+floor(3.*sin(p.x*.21)))/24.);
        vec3 seam=band<.075 ? vec3(.24,.91,.77) : band<.24 ? vec3(.018,.19,.23) : vec3(.012,.036,.066);
        stone=mix(stone,seam+lum*.4,deposit.x);
      }
      if(deposit.y>0.){
        // Stagger the tips and vary the width of adjoining prisms.
        float u=p.x-.38*p.y+sin(p.y*.08)*1.8;
        float column=floor((u+sin(u*.22)*2.)/11.);
        float seed=grain(vec2(column,3.));
        float cut=fract((u+sin(u*.22)*2.)/11.);
        float tip=abs(cut-.45)*14.;
        float v=(p.y+tip+seed*47.)/(17.+18.*seed);
        float facet=grain(vec2(column,floor(v)));
        vec3 amethyst=cut<.09 ? vec3(.33,.21,.76) : cut<.45 ? vec3(.14,.06,.42) : vec3(.044,.014,.15);
        if(fract(v)>.71)amethyst*=cut<.45 ? 1.65 : 2.4;
        if(fract(v)>.94 && facet>.38)amethyst=vec3(.67,.74,1.);
        stone=mix(stone,amethyst*(.38+.81*facet)+lum*.39,smoothstep(.03,.98,deposit.y));
      }
      if(deposit.z>0.){
        float ripple=sin(p.x*.17)+.6*sin(p.x*.38);
        float streak=mod(p.y+floor(ripple*1.7),15.);
        vec3 slick=vec3(.009,.005,.024)+lum*vec3(.12,.06,.24);
        if(edge>.7 || (streak<2. && ripple>-.65)){
          slick=mix(vec3(.24,.065,.37),vec3(.018,.58,.54),smoothstep(-1.,1.,ripple));
          if(ripple>1.16)slick=vec3(.94,.44,.69);
        }
        stone=mix(stone,slick,smoothstep(.03,.95,deposit.z));
      }
      if(deposit.w<0.){
        // Sulphur-yellow veins cut through a dark, granular green matrix.
        float vein=abs(mod(p.y+floor(p.x*.62)+floor(3.*sin(p.x*.48)),15.)-7.);
        float core=(1.-step(1.5,vein))*step(.23,grain(floor(p/4.)));
        vec3 ore=vec3(.034,.083,.05)+vec3(.13,.21,.03)*grit+vec3(.62,.85,.025)*core;
        stone=mix(stone,ore+vec3(.25,.32,.05)*step(.89,grit),-deposit.w);
      }
      if(deposit.w>0.){
        float glint=mod(p.x-floor(p.y*.62),19.);
        float tint=grain(floor(vec2(p.x/10.,(p.y+.36*p.x)/8.)));
        vec3 glass=vec3(.012,.19,.16)+tint*vec3(.04,.21,.17)+lum*.32;
        if(glint<4.)glass+=vec3(.13,.31,.25);
        if(edge>.7 || (glint<1. && tint>.52))glass=vec3(.58,1.,.84);
        stone=mix(stone,glass,smoothstep(.04,.91,deposit.w));
      }
      if(wall)stone*=.48+.52*smoothstep(0.,3.,lip);
      diffuseColor.rgb=stone+vec3(.28,.023,.55)*magic*(lum*3.+.15);
    `);
  };
  return {material,setChapter(chapter:StoryChapter|null,world=false) {
    connected.value=world;
    winter.value=emberSceneFor(chapter)==='snow';
    const theme=chapter?.environment;
    castle.value=theme==='castle';
    keepFires.value=!!chapter?.level.wizard;
    const wall=chapter?.level.upper?.crackedWall;
    if(world) crackedWall.value.set(280,94+worldDepth,2,2).multiplyScalar(22);
    else if(wall) crackedWall.value.set(wall.x,wall.y,wall.w,wall.h).multiplyScalar(22);
    else crackedWall.value.set(0,0,0,0);
    woodland.value=!!chapter?.forest;
    jungle.value=!!chapter?.level.jungle;
    if(theme==='swamp') tint.value.set(.42,.85,.82);
    else if(theme==='island') tint.value.set(1.13,1.45,2.4);
    else if(theme==='desert') tint.value.set(1.14,.91,.98);
    else tint.value.set(1,1,1);
    portal.value.set(chapter?.portal?.x ?? -100,chapter?.portal?.y ?? -100);
  }};
}

function sprite(rows:readonly string[],x:number,y:number,z:number) {
  const canvas=pixels(rows);
  return plane(pixelMap(new T.CanvasTexture(canvas)),canvas.width/22,canvas.height/22,x,y,z);
}

const jetTank=[
    '...kkkkk...', '..kyggBbk..', '.kBBBBbbkk.', 'khhhMMmmmk.', 'kMttttttmk.',
    'ktlWllaatk.', 'ktWllaaTtk.', 'ktllaaTTtk.', 'ktlaaTTttk.', 'kgyggcBBbk.',
    'kBccBBBbbk.', 'ktaTTtttok.', 'kTTtttookk.', '.kMmmmmvk..', '..kBBbbk...',
    '.kgygcBBk..', 'kgyyggcBBk.', 'kbbDDDbbbk.'
];
export function pixelJetpack(texture:T.Texture) {
  // The brass bell sits at the origin so the exhaust pivots with the nozzle.
  const pack=new T.Group();
  pack.position.set(-.49,-.13,.115);
  pack.add(sprite(jetTank,0,9/22,0));
  const nozzle=new T.Group();
  pack.add(nozzle);
  const crown=[
    '..OwwwwwO..', '.OywWWWwyO.', '.gywWWWwyg.', 'OyywWWWwyyO', 'OgywwwwwygO',
    'CgyywWwyygC', '.OgywwwygO.'
  ];
  // Split and reconnect the tongues of fire on successive animation cels.
  const frames=[
    ['.OgyywwygO.', 'COgyywyggO.', 'COgywwygO.C', '.CgywwygO.C', '.OgyyyygO..',
     '.OggygygO..', '..OgyggOC..', 'C.OgyggO...', '..COggOC...', '...OggO....',
     '...OgOC.C..', '...COO..C..', '....OC.....', '....O......', '....C......'],
    ['.CgywwwygO.', '..OyywwygOC', 'C.OgyywyggC', '..OggyyygO.', '..COggyygO.',
     '.C.OOgyygO.', '.C..COgygO.', '....COggOC.', '.....OgOC..', '...C.OgO...',
     '.....COO...', '......OC...', '......C....', '...........', '.....C.....'],
    ['COgywwwygO.', 'COgywwygOC.', '.OgywwygO..', '.CgyyyygO..', '..OgyygOC.C',
     '..OgyygO..C', '..COgygO...', '..COgggOC..', '..C.OggO...', '....OggO...',
     '....COgC...', '.....Og....', '.....OO....', '.....OC....', '.....C.....',
     '....C......', '....C......'],
    ['.OgyywwygO.', '.OgyywyggOC', '.CggywyggOC', 'C.OgyyygOC.', 'C.OgyyggO..',
     '..OgyygOC..', '...OggO.C..', '...OgOC....', '...OO...C..', '...OC......',
     '....C......', '...........', '......C....', '......C....']
  ].map(tail=>pixelMap(new T.CanvasTexture(pixels([...crown,...tail]))));
  const flame=plane(frames[0],11/22,1,0,0,-.055);
  flame.geometry.translate(0,-.5,0);
  const flare=glow(texture,0xff8826,1,1,0,-.32,.24,.8);
  nozzle.add(flame,flare);
  let ignition=0;
  nozzle.visible=false;
  return {pack,nozzle,update(time:number,active:boolean,sideSpeed:number,rise:number,clearance:number) {
    const starting=active && !nozzle.visible;
    nozzle.visible=active;
    if(!active) return;
    if(starting) ignition=time;
    const kick=1-T.MathUtils.smoothstep(time-ignition,0,.18);
    const frame=Math.floor((time-ignition)*18);
    const map=frames[frame%frames.length];
    flame.material.map=map;
    flame.scale.x=(frame%8<4 ? 1 : -1)*(1+kick*.35);
    flame.scale.y=Math.min(clearance,map.image.height/22*(.88+.04*rise+.25*kick));
    nozzle.rotation.z=-T.MathUtils.clamp(sideSpeed*.045,-.38,.38);
    const size=1.38+kick*.9+.10*Math.sin(time*41);
    flare.scale.set(size,size*1.25,1);
    flare.material.opacity=.82+.4*kick;
  }};
}

// Keep the story rig's joints, poses and warp animation under each pixel costume.
type Actor={group:T.Group;head:T.Group};
export function dressFamily(wife:Actor,child:Actor) {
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
}

const hood=[
  '..........kkkkkk........',
  '........kkLLLLAAkk......',
  '......kkLLAAGGGGAkk.....',
  '....kkLAAGGGGGGGGAAkkk..',
  '..kkLAGGGGqqGGGGGGLkgyk.',
  '.kLAGGqqqqqGGGGLLkkgywk.',
  'kLAGqqqooGGGGGLkygBkywk.',
  'kkqqqkoqGGGGLAkcgbbkgyk.',
  '..kkkkoqGGGLGqkkkkkkkk..',
  '.....kqGGGLqkdbbbBBbk...',
  '....koqGGLqkbbpsppbkk...',
  '....kqGGLqkspbpppkkpk...',
  '....kqGLGqpspbpppkwpk...',
  '.....koGLqsspppppkwgpk..',
  '......koGLqbspsppppppk..',
  '......kkqqLqbssbppbbk...',
  '.....krerkkkdbbbssbk....',
  '.....kRrreeerrrbbbk.....',
  '......kRRrrrreeerrrk....',
  '.......kkRRRrrrrRkk.....',
  '.........kkkkkkkk.......'
];
const cloak=[
  '.......kkkkkkkkkk...',
  '......kGGrrrrrrrrk..',
  '.....kGAAGRRrrrrRkk.',
  '....kGAAGGqkkRRRkk..',
  '...kAGGqqkygkicBNk..',
  '..kAGqqqokgBkBbiNk..',
  '..kLLGqokNNcBbiiNk..',
  '.kGqLLokNNcBbiiNNk..',
  '.kGqooqkNBbbNNNNNk..',
  'kAGqoookbbBBggggBk..',
  'kGqoqokBbbBbgdbgBk..',
  'kLqookkNNNNNggggbk..',
  'kqokk.kiiiNNNNNNNk..',
  'kkk...kNNNNNNNNNNk..',
  '......kkkkkkkkkkk...'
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
  '..kkkkkk......',
  '.kGAAALkkgkk..',
  'kGGGGGLkgcggk.',
  'kqqqGGLkcgccck',
  '.kqqGLkBcBcBbk',
  '..kkk.kBbBBbk.',
  '.......kkkkk..'
];

const characters=[
  {
    id:'hearthkeeper',name:'Hearthkeeper',
    legs:[0x205065,0x214158,0x70381c,0x2d6871,0x224957,0x914825],
    face:[
      '.........kkkkkkk........',
      '.......kkgyyygggkk......',
      '......kgywwyyggggckkkk..',
      '.....kgyyygggcccBkkgyyk.',
      '....kyyyggggcBBBkgkywwk.',
      '....kygggcccBBBbkgkywwk.',
      '...kggccBBBBbbbbbkkgyyk.',
      '...kccBBBBbbbbbbbbbkkk..',
      '..kgggggggggggggggggck..',
      '.kBBcccccccccccccccBk...',
      '..kkkbbBccbbssppbbbkk...',
      '....kBBbbppbpppppkkpk...',
      '...kBcbbspsbpppppkwpk...',
      '....kbbBbpssspspppppnk..',
      '.....kRbDCbsCOOOOsssppk.',
      '.....krRkCCOOYYOCOOOOk..',
      '......krkCCODDDDDCCCOCk.',
      '.......kDbCCCOOOODbbDDk.',
      '........kDCCOCOOCOOOCk..',
      '........kDbCCCOCCOCCOk..',
      '.........kDbDCCOCCCDk...',
      '..........kDDbCCCDdk....',
      '...........kkDggyk......',
      '.............kCCOk......',
      '..............kDk.......',
      '...............k........'
    ],
    body:[
      '........kkkkkkkkk...',
      '...kkkkkrrreeerrRk..',
      '..kccBBbkRRrrrrRkk..',
      '.kccBBbkwwwtRRRtpk..',
      '.kBBBBbkpppTtttTnk..',
      '.kbbbgcksspgyttgyk..',
      '.kBgBBbktttTTTTTtk..',
      '.kByBBbkttTtaaatTk..',
      '.kbbbbbktTTooootTk..',
      '.kBBbbbktTTttttttk..',
      '..kkkkkktTTTTTTttk..',
      '.......ktttttttttk..',
      '.......kttttttoook..',
      '.......kooooooook...',
      '........kkkkkkkk....'
    ],
    arm:['..kkkkkk......','.kwwwwpnkkk...','kwnnppsbBBck..','kpppppBbcBBbk.','.kssssbBbBbbk.','..kkkkkBbbbk..','.......kkkk...'],
    boot:['.kBbbk..','.kbbbk..','.kBBcck.','kbbBBBbk','kcyyyygk','kkkkkkkk']
  },
  {
    id:'wayfarer',name:'Wayfarer',
    legs:[0x222142,0x1e1b36,0x53281e,0x384572,0x262548,0x914825],
    face:hood,body:cloak,arm:glove,
    boot:['.kgccBk.', '.kBbkk..', '.kBBcbk.', 'kbbBccBk','kBBBBBBk','kkkkkkkk']
  },
  {
    id:'tinkerer',name:'Tinkerer',
    legs:[0xa33f22,0x542238,0x332640,0xff7926,0xc75823,0x443353],
    face:[
      '.............kk.........',
      '.......kkkk..kWkk.......',
      '.....kkWWWWkkkWWhk...k..',
      '...kkWWWhWWWWWWWhhkkWhk.',
      '...kWWWhhWWWWWWWWWWWWhk.',
      '....khhWWWWWWWWWhhWhhk..',
      '..kkkWWWWWWWhhMMhhhMk...',
      '..kWWWhhhhMssssppbkk....',
      '...khhMMbBBbssbbbkk.....',
      '..khMbbbbygBkkggggkk....',
      '...kbbbBggBkgykLLLbgk...',
      '...kMhWWssbkgaWLkkagk...',
      '..khhWhspsbkgallaTagk...',
      '...kkMhsbsskbTaaaaBbk...',
      '.....khhhsWWkBggggkpsk..',
      '.....kkMhshhpskkbbpsk...',
      '......kBbspsskbbkkkbk...',
      '......krcBsspppppsk.....',
      '......kBercBbbssbk......',
      '.......kBBrrkkkkk.......',
      '........kkkkk...........'
    ],
    body:[
      '.kkk....kkkkkkk.....',
      '.kMk..kkceeeBBckk...',
      '.kMkkkBbkcreebcnk...',
      '..kMgygBkbcrebcnk...',
      '..kBBccBkbbecbckk...',
      '.kgyygBBkBbbbccek...',
      '.kBBbbbBkcebbBccBk..',
      '.kallaBBkcebbbccBk..',
      '.klWlaBbkbByyybBbk..',
      '.klWlaBbkbBybgbbbk..',
      '.kBBbbbBkBbyyyBbBk..',
      '..kgcygBkceccBBcBk..',
      '...kkkkkBeeccBccBk..',
      '.......kBBcBBBBBBk..',
      '........kkkkkkkkk...'
    ],
    arm:['..kkkkkk......','.kceccBgkkk...','kccBBbMNiNNk..','kBccBbMiNimNk.','.kBbbbmNNNNNk.','..kkkkkNNNNk..','.......kkkk...'],
    boot:['.kimNk..','.kNygk..','.kNNMMk.','kNNMhhMk','kNNNmmNk','kkkkkkkk']
  }
] as const;
export type Character=typeof characters[number]['id'];

export const lanternPixels=[
  '..kgk..','.kBBbk.','kgggggk','kbywybk','kgywygk','kbyyybk','kBBBBBk','.kkkkk.'
];

export function mapHero(id:Character,armour=baseArmour) {
  const hero=document.createElement('span');
  hero.className='atlas-sprite';
  hero.append(characterSheet(characters.find(c=>c.id===id)!,true,4,armour));
  return hero;
}
function characterPreview(c:typeof characters[number]) {
  const portrait=document.createElement('span');
  portrait.className='portrait';
  // Keep each idle pose inside the card, including on narrow phone screens.
  portrait.append(characterSheet(c,false,1,baseArmour),characterSheet(c,false,1,baseArmour,1));
  return portrait;
}
export function journalHero(id:Character,armour=baseArmour,jet=false) {
  return characterSheet(characters.find(c=>c.id===id)!,true,1,armour,0,jet);
}
function characterSheet(c:typeof characters[number],map:boolean,frames:number,armour:HeroArmour,firstFrame=0,jet=false) {
  const sheet=document.createElement('canvas');
  // Extra scenery on the sides fills the wider cards on short screens.
  sheet.width=map ? 48 : 144;sheet.height=48*frames;
  sheet.setAttribute('aria-hidden','true');
  const ctx=sheet.getContext('2d')!;
  ctx.imageSmoothingEnabled=false;
  const {heat,mantle}=armour,gear=armour.radiation ? radSuit : heat ? heatSuit : c;
  const collar=heat || mantle!=='none' ? pixels(mantleArt[mantle]) : null;
  const face=pixels(c.face),body=pixels(gear.body),boot=pixels(armour.boots ? gravityBoot : gear.boot),arm=pixels(gear.arm);
  const tank=armour.tank && pixels(airTank);
  const pack=jet && !tank && pixels(jetTank);
  const mask=armour.face==='mask' && pixels(diveMask);
  const mouth=armour.face!=='dry' && pixels(regulator);
  const scene=art[c.id==='hearthkeeper' ? 'cave' : c.id==='wayfarer' ? 'start' : 'snow'].image;
  const scarf=pixels([
    '...........kkk','......kkkkkrrk','..kkkkerrrrrrk','kkererrrrRRRkk',
    'kkrrrRRRkkkk..','.kRRRkkk......','..kkk.........'
  ]);
  const lantern=pixels(lanternPixels);
  function sleeve(x:number,y:number) {
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/2);
    ctx.drawImage(arm,0,0);ctx.restore();
  }
  for(let row=0;row<frames;row++){
    const frame=firstFrame+row;
    const step=frame===2 ? 1 : frame===3 ? -1 : 0;
    const bob=frame%2;
    ctx.setTransform(1,0,0,1,map ? 0 : 48,48*row);
    if(!map) {
      ctx.drawImage(scene,0,scene.height*.12,scene.width,scene.height*.78,-48,0,144,48);
      ctx.fillStyle='#160b29a6';ctx.fillRect(-48,0,144,48);
      ctx.drawImage(art.basalt.image,0,0,360,14,-48,42,144,6);
      ctx.fillStyle='#11091d';ctx.fillRect(11,43,27,2);
    }
    for(let i=0;i<2;i++){
      const stride=i ? step : -step;
      const x=(i ? 17 : 26)+stride*3;
      ctx.fillStyle='#100b1b';ctx.fillRect(x,33,7,9);
      ctx.fillStyle=new T.Color(gear.legs[i*3]).getStyle();ctx.fillRect(x+1,33,5,7);
      ctx.drawImage(boot,x,stride===-1 ? 36 : 38);
    }
    ctx.translate(0,-bob);
    if(c.id==='wayfarer') ctx.drawImage(scarf,4,21+bob);
    sleeve(35+2*step,24);
    ctx.drawImage(body,13,21);
    if(pack)ctx.drawImage(pack,6,18);
    if(tank)ctx.drawImage(tank,8,17);
    if(c.id==='wayfarer') ctx.drawImage(lantern,23,29);
    sleeve(22-3*step,24);
    ctx.drawImage(face,12,5);
    if(mask)ctx.drawImage(mask,20,14);
    if(mouth)ctx.drawImage(mouth,21,20);
    if(collar)ctx.drawImage(collar,12,21);
  }
  return sheet;
}

export function characterPicker(root:HTMLElement,play:HTMLButtonElement,roster:ReturnType<typeof heroRoster>,equip:(id:Character)=>void,onSelect:()=>void) {
  const key='emberdeep.character';
  let saved:string|null=null;
  try { saved=localStorage.getItem(key); } catch { /* Storage is optional. */ }
  const selected=roster.selected(saved);
  const choices=characters.map(character=>{
    const {id,name}=character;
    const label=document.createElement('label');
    const input=document.createElement('input');
    input.type='radio';
    input.name='character';
    input.value=id;
    input.disabled=!roster.has(id);
    input.checked=id===selected;
    input.onchange=()=>{
      if(input.disabled || !input.checked) return;
      equip(id);
      onSelect();
      try { localStorage.setItem(key,id); } catch { /* Storage is optional. */ }
    };
    label.append(input,characterPreview(character),name);
    if(id!=='hearthkeeper') {
      const hint=document.createElement('small');
      hint.textContent=requirements[id];
      label.append(hint);
    }
    root.append(label);
    return input;
  });
  // Start has initial focus. Native radio navigation takes over after Tab.
  play.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    e.preventDefault();
    const available=choices.filter(input=>!input.disabled);
    const index=available.findIndex(input=>input.checked);
    available[(index+(e.key==='ArrowRight' ? 1 : -1)+available.length)%available.length].click();
  });
  root.addEventListener('keydown',e=>{
    if(e.key==='Enter') {
      e.preventDefault();
      play.click();
    }
  });
  equip(selected);
  function refresh(){
    for(const input of choices)input.disabled=!roster.has(input.value as Character);
    root.hidden=!roster.has('wayfarer') && !roster.has('tinkerer');
  }
  refresh();
  return refresh;
}

function lanternBeam() {
  const canvas=document.createElement('canvas');
  canvas.width=72; canvas.height=34;
  const ctx=canvas.getContext('2d')!;
  for(let i=0;i<12;i++){
    ctx.fillStyle='rgba(255,199,92,'+Math.pow(1-i/12,2)*.49+')';
    ctx.fillRect(i*6,15-i,6,4+i*2);
  }
  const beam=plane(pixelMap(new T.CanvasTexture(canvas)),72/22,34/22,.43,.395,-.25);
  beam.geometry.translate(36/22,0,0);
  beam.material.alphaTest=0;
  beam.material.transparent=true;
  beam.material.depthWrite=false;
  beam.material.blending=T.AdditiveBlending;
  return beam;
}

// A narrow strip of cloth with a fixed neck and a free tip. Keep the angles
// in world space so turning around doesn't instantly mirror the whole scarf.
function scarfTail(long:boolean) {
  const steps=12;
  const geometry=new T.PlaneGeometry(1,1,steps,1);
  const positions=geometry.getAttribute('position') as T.BufferAttribute;
  positions.setUsage(T.DynamicDrawUsage);
  const fabric=pixels([
    'kkkkkkkkkkkkkkkkkkkkkk..',
    'eeeeeeeeeeeeeeeeeeerrrkk',
    'rrrrrrrrrrrrrrrrrrrrrkk.',
    'RRRrrrrrRRRRRrrrrRRkk...',
    'kkkkkkkkkkkkkkkkkkk.....'
  ]);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
    map:pixelMap(new T.CanvasTexture(fabric)),side:T.DoubleSide,alphaTest:.5
  }));
  mesh.frustumCulled=false;
  mesh.position.set(-.16,long ? .43 : .39,long ? .015 : -.025);
  const angles=new Float32Array(steps+1);
  let first=true,ripple=0;
  return {mesh,update(time:number,dt:number,vx:number,vy:number,facing:number,water:boolean,tuck:number,originalIdle:boolean) {
    const speed=T.MathUtils.smoothstep(Math.abs(vx),.12,5);
    const flow=water ? .72 : speed;
    const lift=T.MathUtils.clamp(-vy*.064,-.58,.85);
    const heading=T.MathUtils.lerp(facing,Math.sign(vx),speed);
    ripple+=(flow-ripple)*(1-Math.exp(-dt*9));
    const phase=time*(water ? 4 : 10)+(long ? 0 : 1.1);
    // Let a slow ripple travel out from the collar while standing still.
    // Hold each cloth pose for a few frames so tiny edge pixels don't crawl.
    const breeze=Math.floor(time*12)/12*3.6+(long ? 0 : .85);
    const sway=originalIdle ? 0 : (long ? .18 : .15)*(1-T.MathUtils.smoothstep(ripple,0,.35))*
      (1-T.MathUtils.smoothstep(Math.abs(vy),0,2))*(water ? 0 : 1);
    const length=(long ? 1.29 : 1.02)/steps;
    let x=0,y=0;
    for(let i=0;i<=steps;i++) {
      const t=i/steps;
      const drape=T.MathUtils.lerp(1.33,.26,t);
      const angle=heading*(T.MathUtils.lerp(drape,1.62,flow)+lift+(long ? .21 : -.16));
      const ease=first ? 1 : 1-Math.exp(-dt*(long ? 19 : 23)/(1+2*t));
      angles[i]+=(angle-angles[i])*ease;
      // Propagate the wave along the cloth independently of the turn lag.
      const wave=Math.sin(phase-t*7.5)*(originalIdle ? .06+.65*ripple : .71*ripple)*(.45+.55*t);
      const bend=angles[i]+Math.sin(angles[i])*wave;
      // Wrap the cloth around the tucked back without shortening either tail.
      const arc=1.72-t*(long ? 3.22 : 2.8)+.12*wave;
      const flutter=sway*t*Math.sin(breeze-t*4.2);
      const local=T.MathUtils.lerp(facing*bend+flutter,arc,tuck);
      const dx=-Math.sin(local),dy=-Math.cos(local);
      if(i) { x+=dx*length;y+=dy*length; }
      const w=(long ? .125 : .105)*(1-.22*t);
      positions.setXYZ(i,x+w*dy,y-w*dx,0);
      positions.setXYZ(i+steps+1,x-w*dy,y+w*dx,0);
    }
    positions.needsUpdate=true;
    first=false;
  }};
}

// Keep the helmet, beard and hood exactly registered. The Tinkerer's
// illuminated lens dims to a slit when the other heroes close their eyes.
function restingFace(c:typeof characters[number]) {
  const rows:string[]=[...c.face];
  if(c.id==='hearthkeeper') {
    rows[11]='....kBBbbppbppppppppk...';
    rows[12]='...kBcbbspsbppppkkkpk...';
  } else if(c.id==='wayfarer') {
    rows[11]='....kqGGLqkspbppppppk...';
    rows[12]='....kqGLGqpspbpppkkpk...';
    rows[13]='.....koGLqsspppppppgpk..';
  } else {
    rows[10]='...kbbbBggBkgyktttbgk...';
    rows[11]='...kMhWWssbkgTttttTgk...';
    rows[12]='..khhWhspsbkgTallaTgk...';
    rows[13]='...kkMhsbsskbTttttBbk...';
  }
  return spriteMap(rows);
}

// A raised palm needs a wider silhouette than the closed fist on a tool.
const palmUp=[
  '.............kkk',
  '........kk..kcck',
  '.......kgkkkcgBk',
  '.......kcggcBBk.',
  '......kkBcBBbk..',
  '..kkkkwwkbbbk...',
  '.kwwwwppskkk....',
  'kwpppppssk......',
  'kppppsssk.......',
  '.kssskkk........',
  '..kkk...........'
];

export function emberdeepMiner(avatar:ReturnType<typeof miner>) {
  const {head,torso,arm,grip,blockMaterial,clothMaterial}=avatar;
  const climber=climbingMiner(pixels);
  let climbDirty=true;
  avatar.group.add(climber.mesh);
  // All outfits fit the same joints. Reuse the meshes as well as the poses.
  // Warp effects cache a shader per material, so keep each costume distinct.
  const material=(rows:readonly string[])=>new T.MeshBasicMaterial({
    map:spriteMap(rows),side:T.DoubleSide,alphaTest:.5
  });
  function clothing(c:typeof characters[number]|typeof heatSuit,palm:readonly string[]) {
    return {palm:material(palm),travel:travelArt('id' in c ? c.id : c===radSuit ? 'radiation' : 'thermo',c.boot),
      body:material(c.body),arm:material(c.arm),boot:material(c.boot),legs:c.legs};
  }
  let insulated:ReturnType<typeof clothing>|undefined,shielded:ReturnType<typeof clothing>|undefined;
  const outfits=characters.map(c=>{
    const face=material(c.face);
    const palm=c.id==='hearthkeeper' ? palmUp : recolor(palmUp,c.id==='wayfarer'
      ? {w:'L',p:'G',s:'q'} : {w:'c',p:'B',s:'b',g:'M',c:'i',B:'N',b:'m'});
    return {id:c.id,face,awake:face.map!,resting:restingFace(c),...clothing(c,palm)};
  });
  let outfit=outfits[0];
  let worn:ReturnType<typeof clothing>=outfit,armour=baseArmour;
  let bootFrames=worn.travel.boots;
  const heavyBoot=material(gravityBoot),heavyFrames=gravitySteps.map(rows=>spriteMap(rows));
  function part(surface:T.MeshBasicMaterial,x:number,y:number,z:number) {
    const {width,height}=surface.map!.image as HTMLCanvasElement;
    const mesh=new T.Mesh(new T.PlaneGeometry(width/22,height/22),surface);
    mesh.position.set(x,y,z);
    return mesh;
  }
  const face=part(outfits[0].face,-.02,.244,.19);
  const mask=part(material(diveMask),4/22,3/22,.22);
  const mouth=part(material(regulator),5/22,-3/22,.24);
  const tank=part(material(airTank),-12/22,5/22,.10);
  tank.visible=mouth.visible=mask.visible=false;
  const clothes=part(outfits[0].body,-.09,.144,.085);
  const shoulders={none:material(mantleArt.none),charged:material(mantleArt.charged),spent:material(mantleArt.spent)};
  const collar=part(shoulders.none,-.20,.265,.33);
  collar.visible=false;
  const hand=part(outfits[0].arm,.155,0,.105);
  const freeHand=part(outfits[0].arm,.155,0,0);
  avatar.backArm.add(freeHand);
  // Split the same 14-pixel sleeve at the elbow for gestures and swim strokes.
  // One shared column keeps the joint closed when the wrist bends.
  const arms=[hand,freeHand];
  const palms=[avatar.posedFront,avatar.posedBack].map(({upper},i)=>{
    const side=i ? -1 : 1;
    const palm=part(outfit.palm,upper.position.x+side*6/22,0,upper.position.z);
    palm.scale.x=side;
    palm.visible=false;
    torso.add(palm);
    return palm;
  });
  for(const {upper,forearm} of [avatar.posedFront,avatar.posedBack]) {
    for(const [joint,from,to] of [[upper,0,8],[forearm,7,14]] as const) {
      const piece=part(outfits[0].arm,(from+to-7)/44-(joint===forearm ? .21 : 0),0,joint===forearm ? .01 : 0);
      piece.scale.x=(to-from)/14;
      const uv=piece.geometry.getAttribute('uv');
      for(let i=0;i<uv.count;i++) uv.setX(i,(from+uv.getX(i)*(to-from))/14);
      joint.add(piece);
      arms.push(piece);
    }
  }
  const tool=sprite(pick,.19,0,.06);
  const tails=[scarfTail(true),scarfTail(false)];
  const lantern=sprite(lanternPixels,-.09,-.022,.255);
  const boots=[-.075,.075].map(z=>{
    const boot=part(outfits[0].boot,0,0,z+.19);
    avatar.group.add(boot);
    return boot;
  });
  // Dedicated materials allow the two limbs to hold different frames while
  // keeping action sprites and equipment attached to their usual joints.
  const strideArms=[arm,avatar.backArm].map((joint,i)=>{
    const surface=outfit.arm.clone();
    surface.map=outfit.travel.arms[0];
    const mesh=part(surface,0,0,i ? 0 : .105);
    mesh.visible=false;
    joint.add(mesh);
    return mesh;
  });
  const strideBoots=boots.map(boot=>{
    const surface=outfit.boot.clone();
    surface.map=outfit.travel.boots[2];
    const mesh=part(surface,0,0,boot.position.z);
    mesh.visible=false;
    avatar.group.add(mesh);
    return mesh;
  });
  const legMatrix=new T.Matrix4();
  avatar.snowPatches[0].position.set(-.02,.687,.19);
  const beam=lanternBeam();
  head.add(face,beam,mask,mouth);
  torso.add(clothes,collar,lantern,tank,...tails.map(tail=>tail.mesh));
  arm.add(hand);
  grip.add(tool);
  alignActorSprites(avatar.group);
  function equip(id:Character) {
    outfit=outfits.find(item=>item.id===id)!;
    face.material=outfit.face;
    // Keep the crown and eyes fixed while allowing a longer beard over the bib.
    const height=(outfit.awake.image as HTMLCanvasElement).height;
    face.scale.y=height/(22*face.geometry.parameters.height);
    face.position.y=.244+(21-height)/44;
    lantern.visible=id==='wayfarer';
    for(const tail of tails) tail.mesh.visible=lantern.visible;
    beam.position.set(id==='tinkerer' ? .28 : .43,id==='tinkerer' ? .23 : .395,-.25);
    beam.material.color.setHex(id==='tinkerer' ? 0x6fffff : 0xffffff);
    dress();
  }
  function wear(next:HeroArmour) {
    if(armour===next)return;
    armour=next;
    dress();
  }
  function dress(){
    const {heat,mantle}=armour;
    worn=armour.radiation ? (shielded??=clothing(radSuit,recolor(palmUp,radColors))) : heat ? (insulated??=clothing(heatSuit,recolor(palmUp,heatColors))) : outfit;
    climbDirty=true;
    tank.visible=armour.tank;
    mask.visible=armour.face==='mask';
    mouth.visible=armour.face!=='dry';
    collar.visible=heat || mantle!=='none';
    collar.material=shoulders[mantle];
    clothes.material=worn.body;
    for(const palm of palms)palm.material=worn.palm;
    for(const piece of arms)piece.material=worn.arm;
    for(const boot of boots)boot.material=armour.boots ? heavyBoot : worn.boot;
    bootFrames=armour.boots ? heavyFrames : worn.travel.boots;
    worn.legs.forEach((color,index)=>{
      const tint=armour.boots && index%3===2 ? (index===2 ? 0x214ea7 : 0x337edc) : color;
      avatar.legs.setColorAt(index,new T.Color(tint));
    });
    avatar.legs.instanceColor!.needsUpdate=true;
  }
  // The sleeve stays upright while the blade, trail and launcher follow
  // the aim angle. Set the wrist before sampling the rope's endpoint.
  function alignGrip({far}:TravelPose) {
    const wrist=travelGrip(Math.abs(far));
    const x=Math.sign(far)*wrist.x,y=wrist.y;
    const c=Math.cos(arm.rotation.z),s=Math.sin(arm.rotation.z);
    grip.position.set((x*c+y*s)/22,(y*c-x*s)/22,.01);
  }
  return {equip,wear,alignGrip,update(time:number,dt:number,vx:number,vy:number,water:boolean,lit:boolean,tuck:number,climbing:boolean,jetpack:boolean,idle?:IdlePose,travel?:TravelPose,aim=0,originalIdle=false,plottedBoots=!!travel) {
    outfit.face.map=idle?.eyesClosed ? outfit.resting : outfit.awake;
    const shrug=idle?.move==='shrug' && idle.weight>.55;
    for(const palm of palms) {
      palm.visible=shrug;
      if(shrug) {
        palm.position.y=avatar.posedBack.upper.position.y;
        palm.material.color.copy(clothMaterial.color);
      }
    }
    if(shrug) avatar.posedFront.upper.visible=avatar.posedBack.upper.visible=false;
    torso.visible=avatar.legs.visible=!climbing;
    hand.visible=freeHand.visible=!travel;
    for(let i=0;i<2;i++) {
      boots[i].visible=!climbing && !plottedBoots;
      strideBoots[i].visible=!climbing && plottedBoots;
      strideArms[i].visible=!!travel && !climbing;
    }
    climber.mesh.visible=climbing;
    if(climbing) {
      if(climbDirty) {
        climber.equip(outfit.id,armour);
        climbDirty=false;
      }
      // Cancel the normal profile flip. Moving the cursor must not swap hands.
      climber.mesh.scale.x=avatar.group.scale.x;
      climber.update(avatar.group.position.y,jetpack,clothMaterial.color);
      return;
    }
    tool.visible=avatar.pickaxe.visible;
    face.material.color.copy(blockMaterial.emissive).multiplyScalar(blockMaterial.emissiveIntensity).add(blockMaterial.color);
    mask.material.color.copy(face.material.color);
    mouth.material.color.copy(face.material.color);
    tank.material.color.copy(clothMaterial.color);
    clothes.material.color.copy(clothMaterial.color);
    collar.material.color.copy(clothMaterial.color);
    hand.material.color.copy(face.material.color);
    beam.visible=lit;
    // Let the lamp track aim without tipping the face through fractional angles.
    beam.rotation.z=travel ? aim*.76 : 0;
    if(travel) {
      for(let i=0;i<2;i++) {
        const mesh=strideArms[i],frame=i ? travel.near : travel.far;
        mesh.material.map=worn.travel.arms[Math.abs(frame)];
        mesh.material.color.copy(hand.material.color);
        mesh.scale.x=frame<0 ? -1 : 1;
        mesh.rotation.z=-(i ? avatar.backArm : arm).rotation.z;
      }
    }
    if(lantern.visible) for(const tail of tails) {
      tail.update(time,dt,vx,vy,avatar.group.scale.x,water,tuck,originalIdle);
      tail.mesh.material.color.copy(clothMaterial.color);
    }
    lantern.position.x=-.09+(travel?.lanternX ?? 0)/22;
    lantern.rotation.z=travel ? 0 : Math.sin(time*11)*Math.min(.24,Math.abs(vx)*.04);
    lantern.material.color.copy(clothMaterial.color);
    for(let i=0;i<boots.length;i++) {
      avatar.legs.getMatrixAt(3*i+2,legMatrix);
      const m=legMatrix.elements,boot=plottedBoots ? strideBoots[i] : boots[i];
      const angle=Math.atan2(m[1],m[0]);
      if(plottedBoots) boot.material.map=bootFrames[bootFrame(angle)];
      else boot.rotation.z=angle;
      boot.position.x=m[12];
      boot.position.y=m[13]+.08;
      boot.material.color.copy(clothMaterial.color);
    }
  }};
}

// Small silhouettes for the passive abilities, using the pickup colours.
import {bearskinPixels} from './bearskin.ts';
const badges={
  'bearskin-hud':bearskinPixels,
  'spin-hud':abilityPixels.spin,
  'roll-hud':abilityPixels.roll,
  'boost-hud':abilityPixels.ballBoost,
  'boots-hud':abilityPixels.gravityBoots,
  fuel:abilityPixels.jet
};

function pixelHud() {
  const icons={
    ...toolPixels,
    hands:handPixels,
  };
  for(const [name,rows] of Object.entries(icons)){
    const icon=pixels(rows);
    icon.setAttribute('aria-hidden','true');
    document.querySelector('#tool-select [data-tool="'+name+'"]')!.replaceChildren(icon);
  }
  for(const [id,rows] of Object.entries(badges)){
    const icon=pixels(rows);
    icon.setAttribute('aria-hidden','true');
    document.getElementById(id)!.prepend(icon);
  }
  const heartArt=[
    '..kkk...kkk..','.keeek.keeek.','keWrrrkrrrrrk','kewrrrrrrrrrk',
    'krrrrrrrrrrRk','kRrrrrrrrrrRk','.kRrrrrrrrRk.','..kRrrrrrRk..',
    '...kRrrrRk...','....kRrRk....','.....kRk.....','......k......'
  ];
  // Split along a stepped pixel seam so either half can break away independently.
  const seam=[6,6,6,6,5,5,8,7,6,6,7,7];
  for(const heart of document.querySelectorAll('#health span')) {
    heart.replaceChildren(pixels(heartArt));
    for(const left of [true,false]) {
      const piece=pixels(heartArt.map((row,y)=>left ? row.slice(0,seam[y]).padEnd(row.length,'.') :
        row.slice(seam[y]).padStart(row.length,'.')));
      piece.className='filled';
      heart.append(piece);
    }
  }
}

function brazier(texture:T.Texture,x:number,seed=x) {
  const flame=flameSprite('brazier'),fire=flame.mesh;
  fire.position.set(x,.81,.46);
  const light=glow(texture,0xff7416,2.7,2.5,x,1.05,.44,.7);
  return {fire,light,update(time:number){
    flame.update(time,seed);
    light.material.opacity=.8*flicker(time,seed);
  }};
}

function panorama(root:T.Group,scene:EmberScene,sea?:Lagoon,storm=false,hollowKeep=false) {
  const sky=plane(art[scene],1,1,0,0,-12);
  if(hollowKeep){
    // The real throne is fixed to the floor. Mirror the side aisles so
    // the painted throne can't drift past the seated King in parallax.
    sky.geometry.dispose();
    sky.geometry=new T.PlaneGeometry(1,1,3);
    const uv=sky.geometry.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setX(i,i%2 ? .35 : .02);
  }
  // The lagoon shader handles its own sky and reflection together.
  const skyWeather=scene==='desert' ? sandstormSky(sky.material) :
    !sea && scene!=='cave' && scene!=='castle' ? stormSky(sky.material) : undefined;
  sea?.bind(sky.material);
  const jumps=scene==='island' && sea ? dolphins(root,sea) : undefined;
  root.add(sky);
  const cave=scene==='cave',winter=scene==='snow';
  const trail=!cave && !winter && scene!=='start';
  const originX=trail ? 26 : winter ? WIDTH/2 : 21;
  const originY=trail ? 28.3 : winter ? 42 : cave ? 29.35 : SURFACE_Y+2.3;
  const speed=trail ? .12 : winter ? .095 : cave ? .23 : .21;
  // Leave room to pan even in landscape. Keep the eclipse and moon near
  // the top when cropping a wider slice of the illustration.
  const margin=trail ? 1.95 : cave ? 1.65 : 3.25;
  return (cx:number,cy:number,halfWidth:number,halfHeight:number,time:number,intensity:number,drift=0)=>{
    skyWeather?.(scene==='desert' ? drift : time,intensity,storm);
    const rise=trail ? .16 : cave ? .18 : .52;
    const height=2*Math.max(halfHeight+rise+.12,(halfWidth+margin)*9/16);
    const travel=height*8/9-halfWidth-.08;
    const x=travel*Math.tanh((cx-originX)*speed/travel);
    const y=rise*Math.tanh((cy-originY)*.18);
    const offset=halfHeight+.09+rise-y-height*.5;
    const centerY=sea ? sea.centerY(cx,cy,offset,height) : cy+snap(offset);
    sky.scale.set(height*16/9,height,1);
    sky.position.set(cx-snap(x),centerY-12/7,-12);
    sea?.update(time,sky.position.x,centerY,sky.scale.x,height,sky.material.map,intensity);
    jumps?.(time,cx,halfWidth);
  };
}

// Two rows of trees behind the cottage. Paint once at game resolution so
// an entire bank of branches and leaves scrolls as one textured quad.
function grove(root:T.Group,near:boolean) {
  const sheet=document.createElement('canvas');
  sheet.width=22*70;
  sheet.height=22*7;
  const ctx=sheet.getContext('2d')!;
  const greens=near ? ['#092e30','#115038','#357332','#73a33a','#c8cf43'] :
    ['#154454','#195860','#1e715c','#43864f','#96b949'];
  const gold=['#532835','#93351a','#cb5314','#f89316','#ffcb36'];
  const block=(x:number,y:number,w:number,h:number,color:string)=>{
    ctx.fillStyle=color;
    ctx.fillRect(Math.floor(x),sheet.height-Math.floor(y)-h,w,h);
  };
  for(let i=0;i<75;i++) {
    const x=i*21+noise(i,5)*16;
    const high=near ? 42 : 90;
    const height=Math.floor(11+high*noise(i,15)*(.53+.47*Math.sin(i*.65)));
    const amber=near && i%4===0;
    const colors=amber ? gold : greens;
    block(x-1,0,3,height,'#33252d');
    for(let y=height;y>4;y--) {
      const spread=amber ? Math.sqrt(y/height*(1-y/height))*.93 : (1-y/height)*.32;
      const r=height*spread*(.58+.42*((height-y)%8)/7);
      for(let side=-1;side<=1;side+=2) {
        const w=Math.floor(r*(.74+.45*noise(x,y*side)))+1;
        const branch=side<0 ? x-w : x;
        block(branch,y,w+1,2,colors[side<0 ? 0 : 1]);
        // Stagger the lit tips in small clusters, leaving dark hollows below.
        for(let j=1;j<=w;j+=2) {
          const tone=noise(x+side*j,Math.floor(y/3))*.67+noise(y,j)*.33;
          const tint=tone+side*.1+(amber ? .17 : 0);
          if(tint>.4) block(x+side*j-1,y,2,2,colors[tint>.98 ? 4 : tint>.76 ? 3 : tint>.56 ? 2 : 1]);
        }
      }
    }
  }
  const z=near ? -4 : -8;
  const strip=plane(pixelMap(new T.CanvasTexture(sheet)),70,7,0,0,z);
  root.add(strip);
  return (cx:number,cy:number)=>{
    const dx=(cx-21)*(near ? .74 : .43);
    // Keep roots below the grass line, including at the peak of a jump.
    const dy=cy-SURFACE_Y-2.3;
    const rise=Math.min(.14,dy*(near ? .16 : .35));
    strip.position.set(cx-snap(dx),cy+1+z/7-snap(dy-rise),z);
  };
}

function hangingFires(root:T.Group,texture:T.Texture) {
  const chains=new T.Group();
  root.add(chains);
  const fires:ReturnType<typeof brazier>[]=[];
  const links=Array(40).fill(['.kbbk.','kv..bk','kv..vk','.kvvk.','..kb..']).flat();
  for(const [x,y] of [[-11.4,1.8],[-6.3,3.55],[6.9,2.78],[12.4,4.1],[22,2],[31,3.2],[43,2.4],[51,3.7],[64,2]]) {
    const basket=new T.Group();
    basket.position.set(x,y,0);
    const chain=sprite(links,0,1.1+links.length/44,0);
    const iron=sprite([
      '.........kbk.........','........kbvbk........','.......kbk.kbk.......',
      '......kvk...kbk......','.....kvk.....kbk.....','....kvk.......kbk....',
      '...kvk.........kbk...','..kvk...........kbk..','.kvk.............kbk.',
      'kBBBccccccgggggcccBBk','kbbbkbbkbbkbbkbbkbbbk','.kvvbcbkbckbckbcbvvk.',
      '..kkvvbbvvvvvbbvvkk..','....kkvbbbbbvvkkk....','......kkkkkkkkk......',
      '.........kbk.........','..........k..........'
    ],0,.83,.5);
    const flame=brazier(texture,0,x);
    basket.add(chain,iron,flame.fire,flame.light);
    chains.add(basket);
    fires.push(flame);
  }
  return (time:number,cx:number,cy:number)=>{
    chains.position.set(cx-snap((cx-21)*.68),cy-snap(1.7*Math.tanh((cy-29.35)*.35))-5/7,-5);
    for(const flame of fires) flame.update(time);
  };
}

function homestead(root:T.Group,texture:T.Texture) {
  const copse=grove(root,false),hedge=grove(root,true);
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
  return (time:number,cx:number,cy:number)=>{
    copse(cx,cy);
    hedge(cx,cy);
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
    const bank=36+1.3*Math.sin(x*.31)+noise(i,3);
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
  const trees=Array.from({length:12},()=>{
    const tree=plane(art.spruce,.54,1,0,0,-.56);
    root.add(tree);
    return tree;
  });
  const shelter=new T.Group();
  root.add(shelter);
  const supports=[1,-1].map(dir=>{
    const post=sprite(['kdbBcBbk','kdbBcBbk','kdBbcBbk','kdBbcBbk','kdbBcBbk',
      'kdbBccbk','kdBBcBbk','kdbBcBbk'],0,0,-.55);
    const brace=post.clone();
    brace.scale.set(.8,5.5,1);
    brace.rotation.z=-dir*Math.PI/4;
    shelter.add(post,brace);
    return {post,brace,dir};
  });
  const lamp=sprite([
    '....kmk....','....kmk....','....kmk....','....kmk....','....kmk....',
    '....kmk....','....kmk....','....kmk....','...kMMmk...','..kmbcbmk..',
    '.kbbBcBbbk.','kBBBBBBBBBk','.kgyyyyygk.','.kgywwwygk.','.kgywwwygk.',
    '.kgywwwygk.','.kcgyyygck.','kBBBBBBBBBk','.kkkkkkkkk.'
  ],0,-.34,-.42);
  const light=glow(texture,0xff9632,3,3,0,-.54,-.2,.7);
  shelter.add(lamp,light);
  function reset(chapter:StoryChapter,solid:Uint8Array) {
    // Suspended pillars have clouds beneath them all the way across.
    forest.visible=chapter.mountain!==undefined && !chapter.level.mountain?.drops.some(drop=>drop.left<=0 && drop.right>=WIDTH);
    let next=0;
    for(const tree of trees) tree.visible=false;
    const original=chapter.level.layout.solid;
    const avalanche=chapter.level.alpine?.id===125;
    for(let x=4;x<WIDTH-2 && next<trees.length;x++) {
      if(avalanche && x>=hangingDrift.left && x<hangingDrift.right)continue;
      let i=x+(HEIGHT-1)*WIDTH;
      while(i>=WIDTH && !original[i]) i-=WIDTH;
      if(original[i]!==Material.Snow || !original[i-1] || !original[i+1] ||
        !original[x] || Math.abs(x-(chapter.portal?.x ?? WIDTH))<3) continue;
      const tree=trees[next++],h=3.4+3.1*noise(x,7);
      tree.visible=solid[i]===Material.Snow;
      tree.scale.setScalar(h);
      tree.position.set(x+.5,Math.floor(i/WIDTH)+1+h*.5-.24,-.56);
      x+=2+Math.floor(noise(x,19)*4);
    }
    // The drift has its own braced span, not a shelter beneath the post.
    const roof=avalanche ? -1 : original.indexOf(Material.Wood);
    shelter.visible=roof>=0 && solid[roof]===Material.Wood;
    if(!shelter.visible) return;
    let end=roof;
    while(original[end+1]===Material.Wood) end++;
    const y=Math.floor(roof/WIDTH);
    shelter.position.set((roof%WIDTH+end%WIDTH+1)*.5,y,0);
    for(const {post,brace,dir} of supports) {
      const col=dir===1 ? roof : end;
      let base=col-WIDTH;
      while(base>=WIDTH && !original[base]) base-=WIDTH;
      const x=col%WIDTH+.5-shelter.position.x,low=Math.floor(base/WIDTH)+.5-y;
      post.position.set(x,(.2+low)*.5,-.55);
      post.scale.y=(.2-low)*22/8;
      brace.position.set(x+dir*.61,-.53,-.49);
    }
  }
  return {reset,update(time:number,cx:number,cy:number) {
    forest.position.x=cx-43-snap((cx-43)*.49);
    forest.position.y=cy-42-snap(2*Math.tanh((cy-42)*.22));
    light.material.opacity=.7+.09*Math.sin(time*8);
  }};
}

// Story exits all use the same arch. Levels reserve space above its sill.
export function portalFrame(chapter:StoryChapter) {
  if(!chapter.portal) return null;
  const {x,y}=chapter.portal,base=y-.88;
  return {x,base,center:base+1.6};
}

export function emberdeepScenery(texture:T.Texture,damDemo:boolean,lagoon:Lagoon,terrainMaterial:T.Material) {
  const root=new T.Group();
  const layers={start:new T.Group(),cave:new T.Group(),snow:new T.Group()};
  root.add(layers.start,layers.cave,layers.snow);
  const winter=winterForest(layers.snow,texture);
  const particles=stormParticles(root);
  function makeTrail(theme:Environment,chapter:StoryChapter) {
    const group=new T.Group();
    root.add(group);
    art[theme] ??= pixelMap(new T.TextureLoader().load(trailUrl(theme).href));
    const water=theme==='island' || theme==='swamp' ? lagoon : undefined;
    if(water)group.add(water.foreground(chapter.level.island?.dryDock));
    return {group,sky:panorama(group,theme,water,chapter.rain,chapter.level.keep),...trailScenery(group,theme,texture,brazier,chapter)};
  }
  // A canopy map alone has a full-width canvas and dozens of deck pieces.
  // Keep the most recent maps warm without retaining a whole campaign on the GPU.
  const trailViews=new Map<string|number|NonNullable<StoryChapter['level']['river'|'grove'|'flood'|'island']>,ReturnType<typeof makeTrail>>();
  function trimTrailCache() {
    if(trailViews.size<=3) return;
    const [id,stale]=trailViews.entries().next().value!;
    trailViews.delete(id);
    root.remove(stale.group);
    const shared=new Set([texture,...Object.values(art)]);
    const resources=new Set<{dispose():void}>();
    stale.group.traverse(obj=>{
      if(!(obj instanceof T.Mesh || obj instanceof T.Sprite)) return;
      if(obj instanceof T.Mesh) resources.add(obj.geometry);
      if(obj instanceof T.InstancedMesh) resources.add(obj);
      for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]) {
        resources.add(mat);
        if(mat.map && !shared.has(mat.map) && !sharedFireMap(mat.map)) resources.add(mat.map);
      }
    });
    resources.forEach(item=>item.dispose());
  }
  let trail:ReturnType<typeof makeTrail>|undefined;
  const passages=new Map<string,{group:T.Group;markers:ReturnType<typeof trailMarkers>;alpine?:ReturnType<typeof alpineArt>;cues:ReturnType<typeof caveTrialArt>}>();
  let passage:ReturnType<typeof passages.get>;
  const views={
    start:{sky:panorama(layers.start,'start'),middle:homestead(layers.start,texture)},
    snow:{sky:panorama(layers.snow,'snow'),middle:winter.update},
    cave:{sky:panorama(layers.cave,'cave'),middle:hangingFires(layers.cave,texture)}
  };
  let scene:EmberScene='cave',current:StoryChapter|null=null;
  const gateway=new T.Group();
  const gate=plane(art.gate,4.52,4.52,0,2.22,.21);
  const torches=[brazier(texture,-1.78),brazier(texture,1.78)];
  for(const {fire,light} of torches) gateway.add(fire,light);
  const aura=glow(texture,0x9729ff,5,6,0,1.6,-1,.49);
  gateway.add(gate,aura);
  function makeFrostGate(){
    const group=new T.Group(),vortex=portalEffect(texture,true,true);
    vortex.group.position.set(0,1.6,-.14);
    vortex.group.scale.set(1.89,1.68,1);
    group.add(gate.clone(),vortex.group,glow(texture,0x32cdff,5,6,0,1.6,-1,.58));
    for(const {fire,light} of torches)group.add(fire.clone(),light.clone());
    root.add(group);
    return {group,vortex};
  }
  let frostGate:ReturnType<typeof makeFrostGate>|undefined;
  const furnace=glow(texture,0xff4218,13,5,21,25,-2,.6);
  furnace.visible=damDemo;
  root.add(gateway,furnace);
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
  const embers:{x:number;y:number}[]=[];
  function lavaChanged(patches:readonly FluidPatch[]) {
    embers.length=0;
    for(const {surface} of patches) if(surface) {
      const [a,b]=surface;
      if(b.x-a.x>.15) embers.push({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5});
    }
  }
  function terrainChanged(solid:Uint8Array) {
    trail?.terrainChanged(solid);
    if(world?.root.visible) world.terrainChanged(solid);
    if(current && scene==='snow') winter.reset(current,solid);
  }
  let world:ReturnType<typeof worldScenery>|undefined;
  function reset(chapter:StoryChapter|null,portal:T.Group,level?:AuthoredLevel) {
    if(level) {
      if(!world) {
        world=worldScenery(texture,name=>{
          if(name!=='snow' && name!=='cave') art[name] ??=pixelMap(new T.TextureLoader().load(trailUrl(name).href));
          return art[name];
        },brazier);
        root.add(world.root);
      }
      world.setLevel(level);
    }
    if(world) world.root.visible=!!level;
    current=chapter;
    scene=emberSceneFor(chapter);
    lagoon.dusk.value=chapter?.level.island?.id===217;
    lagoon.setSwamp(chapter?.level.jungle,chapter?.rain);
    if(passage) passage.group.visible=false;
    passage=undefined;
    if(chapter && !chapter.environment && (chapter.level.alpine || chapter.level.trial || chapter.level.key || chapter.level.ladders?.length)) {
      passage=passages.get(chapter.name);
      if(!passage) {
        const group=new T.Group();
        root.add(group);
        passage={group,alpine:chapter.level.alpine && alpineArt(group,chapter.level,terrainMaterial),cues:caveTrialArt(group,chapter.level,texture),markers:trailMarkers(group,texture,chapter.level,[],[])};
        passages.set(chapter.name,passage);
      }
      passage.group.visible=true;
    }
    if(trail) trail.group.visible=false;
    trail=undefined;
    if(chapter?.environment) {
      const theme=chapter.environment;
      // Moving scenery is bound to the current puzzle instance, including on restart.
      const id=chapter.level.island ?? chapter.level.flood ?? chapter.level.river ?? chapter.level.grove ?? chapter.forest?.id ?? chapter.level.jungle?.id ?? chapter.level.upper?.map.id ?? chapter.name;
      trail=trailViews.get(id) ?? makeTrail(theme,chapter);
      trailViews.delete(id);
      trailViews.set(id,trail);
      trimTrailCache();
      trail.group.visible=true;
    }
    for(const [name,group] of Object.entries(layers)) group.visible=!level && name===scene;
    embers.length=0;
    const frame=chapter && portalFrame(chapter);
    if(chapter?.secretPortal){
      frostGate??=makeFrostGate();
      frostGate.group.position.set(chapter.secretPortal.x,chapter.secretPortal.y-.88,0);
    }
    if(frostGate)frostGate.group.visible=!!chapter?.secretPortal;
    if(frame) {
      gateway.position.set(frame.x,frame.base,0);
      portal.position.set(frame.x,frame.center,-.14);
      portal.scale.set(1.89,1.68,1);
    }
    for(const wisp of wisps) {wisp.start=-10;wisp.puff.visible=false;}
    lastTick=-1;
  }
  function lights(field:LightField){world?.lights(field);}
  return {root,steam,reset,terrainChanged,lavaChanged,lights,update(time:number,cx:number,cy:number,halfWidth:number,halfHeight:number,cooled:boolean,showPortal:boolean,hasKey:boolean,litSignals:ReadonlySet<Zipline>,simulationTime:number,weather:Weather,wheelsLit:number,bridgeAngle=0,density=1,cityDrop=0,secretFlare=0) {
    const {kind,intensity,drift}=weather;
    const storm=kind==='thunderstorm';
    // Keep passing clouds lighter than the two permanent thunderstorms.
    const shade=storm ? 1 : Math.max(0,intensity)*(scene==='snow' ? .55 : .8);
    particles(simulationTime,cx,cy,halfWidth,halfHeight,weather,density);
    passage?.markers?.update(time,hasKey);
    if(current?.level.alpine)passage?.alpine?.(current.level.alpine);
    if(current?.level.trial)passage?.cues(current.level.trial,simulationTime);
    gateway.visible=!!current?.portal && showPortal;
    if(frostGate?.group.visible)frostGate.vortex.update(time,true,secretFlare);
    if(world?.root.visible) world.update(cx,cy,halfWidth,halfHeight,bridgeAngle,simulationTime,cityDrop);
    else if(scene==='cave' || scene==='snow' || scene==='start') {
      views[scene].sky(cx,cy,halfWidth,halfHeight,time,shade);
      views[scene].middle(time,cx,cy);
    } else {
      trail?.sky(cx,cy,halfWidth,halfHeight,storm ? simulationTime : time,shade,drift);
      trail?.update(time,cx,cy,halfWidth,halfHeight,hasKey,litSignals,current?.level.ziplines,simulationTime,weather,wheelsLit);
    }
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
    for(const torch of torches) torch.update(time);
    motes.visible=scene==='cave' && (!world?.root.visible || cy<82+worldDepth);
    if(scene!=='cave') {
      aura.material.opacity=.6+.12*Math.sin(time*3);
      return;
    }
    aura.material.opacity=(cooled ? .72 : .35)+.12*Math.sin(time*3);
    furnace.material.opacity=(cooled ? .09 : .43)+.055*Math.sin(time*5);
    const distant=Math.round(18*density);
    motes.count=distant+Math.round(Math.min(58,embers.length*3)*density);
    for(let i=0;i<motes.count;i++) {
      const t=(noise(i,12)+time*(.21+.37*noise(i,7)))%1;
      const far=i<distant;
      const source=embers[Math.floor(noise(i,1)*embers.length)];
      const x=far ? cx+T.MathUtils.euclideanModulo(noise(i,1)*26-cx*.55,26)-13 : source.x;
      const y=far ? cy-5 : source.y;
      const r=far ? .045 : t<.34 ? .075 : .046;
      matrix.makeScale(r,r*(i%3===0 ? 1.7 : 1),1)
        .setPosition(x+.31*Math.sin(i+t*6),y+t*(far ? 9 : 1+3.1*noise(i,3)),far ? -3 : .78);
      motes.setMatrixAt(i,matrix);
    }
    motes.instanceMatrix.needsUpdate=true;
  }};
}
