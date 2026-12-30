import { MeshBasicMaterial, Vector4 } from 'three';
import { CAVE_BACK, LIQUID_FRONT, facetMaterial } from './art.ts';
import { Lagoon, lagoonShader } from './lagoon.ts';

const COUNT=4;
const DURATION=.72;
// Three fixed bands in the half-tile next to a bank. Use the same
// thresholds on the water and its foreground tint as the camera moves.
const bankShade=`(floor(clamp(water.w,0.,1.)*3.+.5)/3.)`;
// Use the column surface, so a high reservoir does not acquire a second
// stripe of ocean reflection across its submerged face at sea level.
const horizonWater=`projected && vWaterPoint.y + water.x < nearEdge(vWaterPoint.x)+.75`;

export class WaterRipples {
  readonly material=facetMaterial.clone();
  readonly projected={value:false};
  readonly lagoon=new Lagoon();
  private readonly impacts=Array.from({length:COUNT},()=>new Vector4(0,0,0,-10));
  private readonly clock={value:0};
  private next=0;

  constructor() {
    this.material.onBeforeCompile=shader=>{
      shader.uniforms.waterImpacts={value:this.impacts};
      shader.uniforms.waterTime=this.clock;
      shader.uniforms.projected=this.projected;
      Object.assign(shader.uniforms,this.lagoon);
      shader.vertexShader='attribute vec4 waterData; attribute float streamEnd; varying float endPixels; varying vec4 water; varying vec3 vWaterPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vWaterPoint = position; water = waterData; endPixels = streamEnd;'
      );
      shader.fragmentShader=`
        varying vec3 vWaterPoint;
        varying float endPixels;
        varying vec4 water;
        uniform vec4 waterImpacts[${COUNT}];
        uniform float waterTime;
        uniform bool projected;
        ${lagoonShader}
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        // Runoff and sealed reservoirs above sea level has no horizon reflection.
        if (water.x<0.) {
          // Follow the moving water on the same pixel grid as the banks.
          // Shimmering streaks travel down through the thinning curtain.
          vec2 pixel=floor(vWaterPoint.xy*22.);
          float col=floor(vWaterPoint.x);
          float t=floor(waterTime*24.)/24.;
          // Sample in travel time from the lip. Equal time intervals
          // cover more pixels near the bottom, less in thick silt or acid.
          float drop=floor(water.w*22.)/22.;
          float y=44.*(1.-sqrt(1.+drop))+t*86.*(1.-.6*water.y);
          float width=1.+13.*sqrt(-water.x);
          float axis=pixel.x+.5-abs(water.z)*22.;
          float curl=smoothstep(0.,.65,drop)*(1.3*sin(y*.064+col*3.)+.7*sin(y*.15+col));
          float edge=width-abs(axis+curl);
          float lane=floor((pixel.x+curl)*.5);
          float phase=lane*13.7+sin(lane*57.)*8.;
          float streak=sin(y*.18+t*5.+phase)+.6*sin(y*.39+phase*2.);
          // Break up the leading edge of a fresh pour. Once it reaches
          // the pool the same moving strands end in small flecks of foam.
          float foot=floor(abs(endPixels)-1.+.001);
          float wave=sin(pixel.x*.49+t*6.)+.55*sin(phase+t*8.);
          if(endPixels<0. && foot<3.+2.*wave+.22*abs(axis))discard;
          if(edge<0. && (edge< -1.5 || streak<1.))discard;
          vec3 stream=mix(vec3(.008,.18,.28),vec3(.02,.55,.77),.5+.32*streak);
          if(water.z<0.)stream.b+=.14;
          if(streak>1.28 || (edge<1. && streak>.2) || (drop<.1 && streak>.0)
              || (endPixels>0. && foot<1.5+wave+streak))stream=vec3(.59,.97,1.);
          diffuseColor.rgb=mix(stream,vColor.rgb*(1.1+.4*streak),water.y);
        } else if (${horizonWater}) {
          diffuseColor.rgb=lagoonWater(projectSea(vWaterPoint));
        } else {
          vec2 p = vWaterPoint.xy + vec2(0.,vWaterPoint.z*.23);
          float t = floor(waterTime*9.)/9.;
          float ray = floor((p.x-.13*p.y)*4.)*.25;
          float light = step(.6,sin(ray*5.+sin(ray*2.7+t)));
          float row = floor(p.y*22.);
          float glint = sin(p.x*6.+row*13.+t*3.+sin(p.x*5.-t*1.7))+cos(row*2.+t+p.x*2.7);
          bool icy = water.z>.5;
          float depth = floor(6.*(1.-smoothstep(0.,3.,water.x)))/6.;
          diffuseColor.rgb = mix(vec3(.001,.024,.044),vec3(.001,.195,.21),depth)
            + vec3(.001,.05,.06)*light*(.3+depth) + step(1.96,glint)*vec3(.016,.14,.16);
          if (icy) diffuseColor.rgb += vec3(.006,.003,.08+.27*depth+.07*light);
          if (vWaterPoint.z < ${LIQUID_FRONT-.0005} || vColor.g>.5)
            diffuseColor.rgb = glint>.62 ? vec3(.78,1.,1.) : glint>-.7 ? vec3(.01,.81,.94) : vec3(.005,.4,.52);
          vec3 silt = vColor.rgb*(.58+.42*depth+.18*light);
          diffuseColor.rgb = mix(diffuseColor.rgb,silt,water.y);
          float bank=${bankShade};
          // Retain some of the lost blue on the pool itself where the
          // foreground tint clears the rock. Otherwise it adds a dark rim.
          diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb,.11*bank);
          diffuseColor.rgb*=1.-.128*bank;
        }
        // Shade the existing top faces so ripples follow slopes and stop at rock.
        if (vWaterPoint.z < ${LIQUID_FRONT-.0005}) {
          float crest = 0.0;
          float trough = 0.0;
          for (int i = 0; i < ${COUNT}; i++) {
            vec4 impact = waterImpacts[i];
            float age = waterTime - impact.w;
            if (age < 0.0 || age > ${DURATION}) continue;
            vec2 offset = vWaterPoint.xz - impact.xz;
            float distanceFromCenter = length(offset * vec2(1.0, 1.8));
            float radius = 0.12 + 1.65 * age;
            float edge = distanceFromCenter - radius;
            float ring = 1.0 - smoothstep(0.028, 0.098, abs(edge));
            float wake = 1.0 - smoothstep(0.015, 0.085, abs(edge + 0.16));
            float heightFade = 1.0 - smoothstep(0.14, 0.42, abs(vWaterPoint.y - impact.y));
            float fade = heightFade * (1.0 - age / ${DURATION});
            crest = max(crest, ring * fade);
            trough = max(trough, wake * fade);
          }
          vec3 highlight = diffuseColor.rgb * 1.7 + vec3(0.21);
          diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - trough * 0.24), highlight, crest * 0.85);
        }
      `);
    };
  }

  // Carry the same moving reflections over submerged sprites. Local vertices
  // still align with the water mesh because the tint moves along the view ray.
  bindTint(material:MeshBasicMaterial) {
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.lagoon,{projected:this.projected});
      shader.vertexShader='attribute vec4 waterData; varying vec4 water; varying vec3 vWaterPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vWaterPoint=position; water=waterData;'
      );
      shader.fragmentShader=`
        varying vec3 vWaterPoint;
        varying vec4 water;
        uniform bool projected;
        ${lagoonShader}
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        // The tint sits in front of the terrain as well as the swimmer.
        // Keep the outer band clear where rock protrudes into the water.
        diffuseColor.a*=1.-${bankShade};
        if (${horizonWater}) {
          // The thin lip overlaps the face. Tint sprites only once.
          if (vWaterPoint.z > ${LIQUID_FRONT+.0005}) discard;
          vec2 point=projectSea(vWaterPoint);
          float edge=nearEdge(point.x);
          float below=max(0.,edge-point.y);
          if (rainMix>0.) diffuseColor.rgb=stormTint(diffuseColor.rgb);
          if (below<2.7) {
            diffuseColor.rgb=mix(lagoonSurface(point,edge,below),diffuseColor.rgb,smoothstep(.22,2.7,below));
            diffuseColor.a*=mix(.68,1.,smoothstep(.0,1.8,below));
          }
        }
      `);
    };
  }

  add(x:number,y:number,cap:number,time:number) {
    const depth=(LIQUID_FRONT-CAVE_BACK)*cap;
    this.impacts[this.next].set(x,y,LIQUID_FRONT-Math.min(.45,depth*.5),time);
    this.next=(this.next+1)%COUNT;
  }

  update(time:number) { this.clock.value=time; }

  clear() {
    for(const impact of this.impacts) impact.w=-10;
    this.next=0;
  }
}
