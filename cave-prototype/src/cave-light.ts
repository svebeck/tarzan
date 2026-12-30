import * as T from 'three';
import {LightField,lampRadiusScale} from './light-field.ts';
import {CAMERA_LIFT} from './render-scale.ts';

export function caveLightProfile(depth:number) {
  const deep=T.MathUtils.smoothstep(depth,3,51);
  return {
    radius:T.MathUtils.lerp(14,5.6,deep)*lampRadiusScale,
    darkness:T.MathUtils.lerp(.34,.75,deep),
  };
}

export function caveLight() {
  const field=new LightField();
  const texture=new T.DataTexture(field.data,field.width,field.height,T.RGBAFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;
  const uniforms={
    lightMap:{value:texture},lightView:{value:new T.Vector4()},shadowMix:{value:0},
    center:{value:new T.Vector2()},halfView:{value:new T.Vector2()},
    radius:{value:0},darkness:{value:0},
    groundMask:{value:false},surface:{value:0},
  };
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:/* glsl */`
      varying vec2 screenPoint;
      void main() {
        screenPoint = position.xy;
        gl_Position = vec4(screenPoint, 0.0, 1.0);
      }
    `,
    fragmentShader:/* glsl */`
      varying vec2 screenPoint;
      uniform sampler2D lightMap;
      uniform vec4 lightView;
      uniform float shadowMix;
      uniform vec2 center;
      uniform vec2 halfView;
      uniform float radius;
      uniform float darkness;
      uniform bool groundMask;
      uniform float surface;
      void main() {
        vec2 offset = (screenPoint - center) * halfView;
        float distanceFromLamp = length(offset);
        float shade = smoothstep(radius * 0.32, radius, distanceFromLamp);
        float underground = groundMask ? smoothstep(0.15, 2.3, (surface - screenPoint.y) * halfView.y) : 1.0;
        vec3 ink=vec3(0.004,0.009,0.015);
        float opacity=shade*darkness;
        if(shadowMix>0.0){
          vec4 light=texture2D(lightMap,lightView.xy+screenPoint*lightView.zw);
          float lit=max(max(light.r,light.g),max(light.b*.85,light.a));
          opacity=mix(opacity,1.0-lit,shadowMix);
          ink=mix(ink,vec3(.0006,.0003,.0018),shadowMix);
          vec3 weights=light.gba*light.gba*shadowMix*vec3(.17,.18,.23);
          vec3 glow=weights.x*vec3(1.,.32,.035)+weights.y*vec3(.015,.90,.68)+weights.z*vec3(1.,.13,.008);
          float glowAlpha=weights.x+weights.y+weights.z;
          ink=(ink*opacity+glow)/max(.001,opacity+glowAlpha);
          opacity+=glowAlpha*(1.-opacity);
        }
        gl_FragColor=vec4(ink,opacity*underground);
        #include <colorspace_fragment>
      }
    `,
  }));
  mesh.frustumCulled=false;
  mesh.renderOrder=8;
  const point=new T.Vector3();

  return {mesh,field,update(camera:T.OrthographicCamera,x:number,y:number,z:number,depth:number,outdoorSurface?:number,shadowMix=0) {
    const fade=outdoorSurface===undefined ? 1 : T.MathUtils.smoothstep(depth,.25,4);
    mesh.visible=fade>0;
    if(!mesh.visible) return;
    const {radius,darkness}=caveLightProfile(depth);
    uniforms.shadowMix.value=shadowMix;
    if(shadowMix>0){
      if(field.update(x,y))texture.needsUpdate=true;
      const u=field.scale/field.width,v=field.scale/field.height;
      uniforms.lightView.value.set((camera.position.x-field.left)*u,(camera.position.y-CAMERA_LIFT-field.bottom)*v,
        camera.right*u,camera.top*v/camera.matrixWorld.elements[5]);
    }
    point.set(x,y,z).project(camera);
    uniforms.center.value.set(point.x,point.y);
    uniforms.halfView.value.set((camera.right-camera.left)*.5,(camera.top-camera.bottom)*.5);
    uniforms.radius.value=radius;
    uniforms.darkness.value=darkness*fade;
    uniforms.groundMask.value=outdoorSurface!==undefined;
    if(outdoorSurface!==undefined) uniforms.surface.value=point.set(x,outdoorSurface,0).project(camera).y;
  }};
}
