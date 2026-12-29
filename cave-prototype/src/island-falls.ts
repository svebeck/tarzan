import * as T from 'three';
import {falls,type IslandTrial} from './island-trial.ts';
import {CAMERA_DISTANCE,CAMERA_LIFT} from './render-scale.ts';

// The head pool and plunge pool are simulated liquid. Join them with a
// fast, aerated curtain. Sample on the same pixel grid as the terrain.
export function channelFalls(root:T.Group,trial:IslandTrial) {
  const height=falls.top-falls.pool;
  const time={value:0},impact={value:-1};
  const lift={value:new T.Vector2()};
  const sheet=new T.Mesh(new T.PlaneGeometry(44,height+8),new T.ShaderMaterial({
    uniforms:{time,impact,lift,drop:{value:height}},
    vertexShader:`
      varying vec2 local;
      uniform float drop;
      void main(){
        local=position.xy+vec2(-7.,drop*.5+3.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 local;
      uniform float time,impact,drop;
      uniform vec2 lift;
      float hash(float n){return fract(sin(n*43.73)*4375.21);}
      void main(){
        vec2 p=floor(local*22.)/22.;
        float t=floor(time*24.)/24.;
        float x=p.x, y=p.y;
        float d=drop-y;
        float f=sqrt(clamp(d/drop,0.,1.));
        float w=hash(floor(y*11.+t*91.));
        float front=7.6*f+.35+.16*w+.11*sin(26.*f-t*7.);
        float u=x-front;
        vec3 deep=vec3(.014,.22,.46),blue=vec3(.018,.54,.75);
        vec3 mint=vec3(.14,.86,.89),ice=vec3(.63,.98,1.),white=vec3(.98,1.,1.);
        vec3 col=vec3(0.);
        bool show=false;
        // A standing wave lifts the upper branch. Keep the stream below
        // the raft and behind the rock that splits the two routes.
        if(lift.y>0. && x<0. && d<.24 && d> -lift.y-.2) {
          float dx=x-lift.x;
          float top=lift.y*clamp(1.5-abs(dx)*.24,0.,1.);
          float rim=top+d+.09*sin(x*9.-t*16.);
          float streak=hash(floor(x*8.)+floor(t*2.));
          if(rim>0. && top>0. && !(x>=-15. && x<=-7. && d<=-3.)) {
            col=rim<.19 ? white : rim<.44 || streak>.87 ? mint : blue;
            if(hash(floor(15.*x)+41.*floor(d*2.+t*9.))>.86)col=ice;
            show=true;
          }
        }
        // Whitewater racing over the last few feet of the sill.
        float crest=.06+.07*sin(5.*x-11.*t)+.07*hash(floor(x*8.-t*31.));
        if(x<.5 && x>-6. && d<.72 && d>-crest) {
          float line=hash(floor(x*2.-t*9.)+floor(d*21.)*19.);
          if(x>-1.2 || line>.71 || d<.07) {
            col=d<.02 || line>.85 ? white : d<.17 ? ice : line>.46 ? mint : blue;
            show=true;
          }
        }
        // A streamline accelerates with gravity. Break up the different
        // ribbons independently instead of scrolling a repeating stripe.
        if(d>=0. && y>=0. && x>-.22 && u<0.) {
          float a=(x+.15)/(front+.15);
          float strand=floor(a*48.+sin(f*13.+a*5.-3.*t)*.6);
          float band=hash(floor(strand/4.));
          float lane=hash(strand);
          float stroke=hash(floor((f-t*(.76+lane*.28))*7.)+strand*37.);
          float v=.23*lane+.33*band+.27*stroke+.48*a+.17*(1.-f);
          col=v<.46?deep:v<.68?blue:v<.85?mint:v<1.?ice:white;
          if(u>-.17 || (a>.76 && stroke>.77))col=white;
          show=true;
        }
        if(d>0. && u>0. && u<1.6 && hash(floor(u*12.)+floor(f*112.-t*88.)*71.)>.93+.04*u) {
          col=ice;show=true;
        }
        // Turbulence at the foot of the falls, followed by the raft's wake.
        float age=max(0.,impact);
        float bump=impact>=0.?max(0.,1.-age*1.35):0.;
        float plume=1.6*max(0.,1.-abs(x-6.)*.19);
        float spray=1.8*bump*max(0.,1.-abs(x-10.2)*.24);
        float wave=max(plume,spray)*(.69+.19*sin(4.*x-8.*t)+.15*sin(8.*x+t*10.));
        float foam=hash(floor(x*7.-t*8.)+floor(y*10.+t*6.)*53.);
        if(y>-.32 && y<wave+.2*foam && x>0. && x<12.+2.*bump) {
          col=y>wave-.16 || foam>.76?white:foam>.33?ice:mint;
          show=true;
        }
        if(!show)discard;
        gl_FragColor=vec4(col,1.);
      }
    `
  }));
  sheet.position.set(falls.lip-7,falls.pool+height/2+3+.66*CAMERA_LIFT/CAMERA_DISTANCE,.66);
  root.add(sheet);

  // A single instanced draw for the spray. The extra bank of droplets
  // launches from the two ends of the raft when the hull hits the lagoon.
  const spray=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xe6ffff}),92);
  spray.frustumCulled=false;
  root.add(spray);
  const matrix=new T.Matrix4();
  return ()=>{
    time.value=trial.time;
    const boat=trial.pads[0];
    lift.value.set(boat.x-falls.lip,boat.y-boat.base);
    impact.value=trial.plunge==='landing' ? trial.timer : -1;
    let count=0;
    for(let i=0;i<92;i++) {
      const wake=i>=44,sign=i%2 ? 1 : -1;
      const seed=(i*.618034)%1,speed=(i*.39193)%1;
      const age=wake ? impact.value-seed*.13 : (trial.time+seed)%.86;
      if(age<0 || age>1)continue;
      const h=age*((wake?8:4.7)+speed*4-12*age);
      if(h<0)continue;
      const x=falls.lip+(wake?10.1+sign*1.8:6)+sign*age*(2+5*seed)+(wake?age*2:0);
      const size=(1+i%3)/22;
      matrix.makeScale(size,size*1.6,1).setPosition(x,falls.pool+.24+h,.91);
      spray.setMatrixAt(count++,matrix);
    }
    spray.count=count;
    spray.instanceMatrix.needsUpdate=true;
  };
}

// A continuous core, narrow streams and atomised spray at the crest.
// Both shafts use the same flow, with the player in front of the plume.
export function pressureJet(root:T.Group,trial:IslandTrial,x:number,base:number,height:number){
  const time={value:0};
  const sheet=new T.Mesh(new T.PlaneGeometry(5,height+1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,height:{value:height}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float time,height;
      varying vec2 coord;
      float hash(float n){return fract(sin(n*43.73)*4375.21);}
      void main(){
        vec2 p=floor((coord-vec2(.5,0.))*vec2(5.,height+1.)*22.)/22.;
        float t=floor(time*22.)/22., f=p.y/height;
        float lane=floor((p.x+.09*sin(p.y*2.-t*12.))*11.);
        float speed=7.+hash(lane)*4.;
        float pulse=hash(floor((p.y-speed*t)*1.3)+lane*71.);
        float edge=abs(p.x)-(.95+.45*f*f+.11*sin(p.y*4.-t*11.));
        float mist=hash(lane*13.+floor((p.y-speed*t)*8.));
        float crest=f+.09*hash(lane)+.04*sin(lane+5.*t);
        if(crest>1.07 || edge>.65 || (edge>.08 && mist<.94) || (crest>.94 && pulse<.62))discard;
        vec3 col=pulse<.48?vec3(.012,.33,.62):vec3(.03,.72,.84);
        if(edge>.0 || pulse>.86 || crest>.93)col=vec3(.63,1.,1.);
        gl_FragColor=vec4(col,(edge>0. || crest>.93) ? .91 : .4+.27*pulse);
        #include <colorspace_fragment>
      }
    `
  }));
  sheet.position.set(x,base+(height+1)/2+.77*CAMERA_LIFT/CAMERA_DISTANCE,.77);
  root.add(sheet);
  return ()=>{sheet.visible=trial.open;time.value=trial.time;};
}
