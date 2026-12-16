import * as T from 'three';

export function caveLightProfile(depth:number) {
  const deep=T.MathUtils.smoothstep(depth,3,51);
  return {
    radius:T.MathUtils.lerp(14,5.6,deep),
    darkness:T.MathUtils.lerp(.34,.75,deep),
  };
}

export function caveLight() {
  const uniforms={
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
        gl_FragColor = vec4(0.004, 0.009, 0.015, shade * underground * darkness);
        #include <colorspace_fragment>
      }
    `,
  }));
  mesh.frustumCulled=false;
  mesh.renderOrder=8;
  const point=new T.Vector3();

  return {mesh,update(camera:T.OrthographicCamera,x:number,y:number,z:number,depth:number,outdoorSurface?:number) {
    const fade=outdoorSurface===undefined ? 1 : T.MathUtils.smoothstep(depth,.25,4);
    mesh.visible=fade>0;
    if(!mesh.visible) return;
    const {radius,darkness}=caveLightProfile(depth);
    point.set(x,y,z).project(camera);
    uniforms.center.value.set(point.x,point.y);
    uniforms.halfView.value.set((camera.right-camera.left)*.5,(camera.top-camera.bottom)*.5);
    uniforms.radius.value=radius;
    uniforms.darkness.value=darkness*fade;
    uniforms.groundMask.value=outdoorSurface!==undefined;
    if(outdoorSurface!==undefined) uniforms.surface.value=point.set(x,outdoorSurface,0).project(camera).y;
  }};
}
