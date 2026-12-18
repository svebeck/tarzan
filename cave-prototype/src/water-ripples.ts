import { Vector4 } from 'three';
import { CAVE_BACK, LIQUID_FRONT, facetMaterial } from './art.ts';
import { Lagoon, lagoonShader } from './lagoon.ts';

const COUNT=4;
const DURATION=.72;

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
      shader.vertexShader='attribute vec3 waterData; varying vec3 water; varying vec3 vWaterPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vWaterPoint = position; water = waterData;'
      );
      shader.fragmentShader=`
        varying vec3 vWaterPoint;
        varying vec3 water;
        uniform vec4 waterImpacts[${COUNT}];
        uniform float waterTime;
        uniform bool projected;
        ${lagoonShader}
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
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
        // Fresh runoff high above the swamp has no horizon reflection.
        if (projected && (!marsh || vWaterPoint.y < nearEdge(vWaterPoint.x)+.75)) {
          if (abs(vWaterPoint.z-${LIQUID_FRONT})>.0005) {
            diffuseColor.rgb=lagoonSurface(projectSea(vWaterPoint));
            if (vWaterPoint.z > ${LIQUID_FRONT}) diffuseColor.rgb+=marsh ? vec3(.075,.21,.05) : vec3(.2,.48,.41);
          } else if (marsh) {
            vec3 tint=mix(vec3(.003,.033,.024),vec3(.01,.20,.085),depth);
            float streak=sin(floor(p.x*22.)*.28+t*1.4)+.6*sin(row+p.x*4.-t);
            tint+=vec3(.016,.09,.027)*step(water.x,.08+.04*streak);
            diffuseColor.rgb=tint+vec3(.002,.034,.014)*light*(.3+depth)
              +step(1.94,glint)*vec3(.044,.12,.038);
          } else {
            float clarity=floor(16.*(1.-smoothstep(0.,3.7,water.x)))/16.;
            vec3 tint=mix(vec3(.002,.047,.135),vec3(.001,.46,.54),clarity);
            float ripple=sin(floor(p.x*22.)*.28+t*2.)+.6*sin(row+p.x*4.-t);
            tint+=vec3(.035,.22,.21)*step(water.x,.095+.046*ripple);
            tint+=vec3(.03,.11,.08)*step(1.05,ripple)*smoothstep(.85,1.,clarity);
            diffuseColor.rgb=tint+vec3(.002,.07,.07)*light*(.3+depth)
              +step(1.94,glint)*vec3(.06,.3,.28);
          }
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
