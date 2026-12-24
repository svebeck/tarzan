import * as T from 'three';
import {noise} from './art.ts';
import type {Weather} from './weather.ts';
import {stormPhase} from './canopy.ts';
import {snapPixel} from './render-scale.ts';

export function stormFlash(time:number) {
  const phase=stormPhase(time);
  return phase>0 ? Math.exp(-phase*12) : 0;
}

// Grade only the distant landscape. Platforms, lanterns and the player retain
// their normal contrast even during a strike.
export function stormSky(material:T.MeshBasicMaterial) {
  const flash={value:0},mix={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.skyFlash=flash;
    shader.uniforms.skyMix=mix;
    shader.fragmentShader='uniform float skyFlash,skyMix;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 forest = diffuseColor.rgb;
      float lightness = dot(forest,vec3(.30,.58,.12));
      vec3 dusk = mix(vec3(.006,.009,.028),vec3(.068,.13,.245),lightness);
      dusk += forest * vec3(.034,.024,.059);
      // Keep pinpoints of warm light in the tree houses.
      float windows = smoothstep(.83,1.,forest.r)*smoothstep(.42,.85,forest.g)
                      * (1.-smoothstep(.05,.23,forest.b));
      dusk += vec3(.44,.16,.025)*windows;
      diffuseColor.rgb = mix(forest,dusk + skyFlash*(.045+lightness)*vec3(.32,.44,.72),skyMix);
    `);
  };
  return (time:number,intensity:number,storm:boolean)=>{
    mix.value=intensity;
    flash.value=storm ? stormFlash(time) : 0;
  };
}

// Wind-driven veils wash out distant dunes, leaving the playable terrain sharp.
export function sandstormSky(material:T.MeshBasicMaterial) {
  const dust={value:new T.Vector2()};
  material.onBeforeCompile=shader=>{
    shader.uniforms.dust=dust;
    shader.fragmentShader='uniform vec2 dust;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(dust.y>0.) {
        vec2 p=floor(vMapUv*vec2(512.,288.));
        float x=p.x-dust.x*94.;
        float billow=sin(.019*x+.08*p.y)+.6*sin(.051*x-.105*p.y);
        float drift=sin(.16*p.y+billow+.009*x);
        float veil=floor(6.*smoothstep(-1.6,1.8,billow*.75+drift))/6.;
        float lightness=dot(diffuseColor.rgb,vec3(.30,.58,.12));
        vec3 amber=mix(vec3(.18,.044,.022),vec3(.99,.52,.15),lightness);
        vec3 haze=mix(amber,vec3(.87,.33,.072),.27+.54*veil);
        diffuseColor.rgb=mix(diffuseColor.rgb,haze,dust.y);
      }
    `);
  };
  return (drift:number,intensity:number)=>{dust.value.set(Math.round(drift*20)/94,intensity);};
}

export function stormParticles(root:T.Group) {
  // A single batch of fine streaks behind the platforms, with a few
  // brighter, faster drops in front. Snap to the same grid as the canopy.
  const drops=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,opacity:.48
  }),360);
  drops.visible=false;
  drops.frustumCulled=false;
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(drops);
  const matrix=new T.Matrix4();
  const bright=new T.Color(0xb9e8ff),dim=new T.Color(0x779cc5);
  const grains=[new T.Color(0xffe6a3),new T.Color(0xd77d32),new T.Color(0xffba57)];
  const seeds=Array.from({length:drops.count},(_,i)=>{
    const near=i%7===0;
    return {x:noise(i,8),y:noise(i,10),z:near?1.65:-.62,
      length:(near?8:4)+Math.floor(5*noise(i,13)),speed:(near?19:13)+noise(i,9)*6};
  });
  const wrap=(v:number,span:number)=>v-span*Math.floor(v/span);
  return (time:number,cx:number,cy:number,hw:number,hh:number,
          {floor,intensity,kind,wind,drift}:Weather,density=1)=>{

    drops.visible=!!floor && intensity>0;
    if(!drops.visible || !floor) return;
    const width=2*hw+2,height=2*hh+2;
    const slant=wind/20;
    const sand=kind==='sandstorm';
    drops.material.opacity=intensity*(sand ? .7 : kind==='thunderstorm' && stormPhase(time)>0 ? .65 : .46);
    let visible=0;
    const count=Math.round(seeds.length*density);
    for(let i=0;i<count;i++) {
      const d=seeds[i];
      if(sand) {
        const x=cx+wrap(d.x*width+drift*d.speed/14-cx,width)-width/2;
        const y=cy+wrap(d.y*height+.35*Math.sin(time*3+i)+.56*Math.sin(.28*x+time*2+d.y*12)-cy,height)-height/2;
        const length=(1+i%4+(d.z>0 ? 3 : 0))/22;
        if(y-.08<Math.max(floor[Math.floor(x-length/2)] ?? 0,floor[Math.floor(x+length/2)] ?? 0)) continue;
        matrix.makeScale(length,(i%11===0 ? 2 : 1)/22,1);
        matrix.setPosition(snapPixel(x),snapPixel(y)+d.z/7,d.z);
        drops.setColorAt(visible,grains[i%3]);
        drops.setMatrixAt(visible++,matrix);
        continue;
      }
      const x=cx+wrap(d.x*width+drift*d.speed/20-cx,width)-width/2;
      const y=cy+wrap(d.y*height-time*d.speed-cy,height)-height/2;
      const h=d.length/22;
      if(y-h/2<(floor[Math.floor(x)] ?? 0)) continue;
      matrix.set(1/22,-h*slant,0,snapPixel(x), 0,h,0,snapPixel(y)+d.z/7, 0,0,1,d.z, 0,0,0,1);
      drops.setColorAt(visible,d.z>0 ? bright : dim);
      drops.setMatrixAt(visible++,matrix);
    }
    drops.count=visible;
    if(drops.instanceColor) drops.instanceColor.needsUpdate=true;
    drops.instanceMatrix.needsUpdate=true;
  };
}
