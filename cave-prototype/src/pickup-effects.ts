import * as T from 'three';
import { upgrades, type Upgrade } from './upgrades.ts';

type Animate = (t:number) => void;
type GoldSource='cache'|'chest'|'boss';
type FlightOptions={sprite?:HTMLCanvasElement;glow?:string;flightMs?:number};
type Effect = { root:T.Group; duration:number; started:number; facing:number; update:Animate };
type AddMesh = (geometry:T.BufferGeometry, opacity?:number) => T.Mesh;
type AddSparks = (count:number, pose:(spark:T.Object3D,index:number,t:number)=>void) => void;
const TWO_PI=Math.PI*2;

function makeEffect(kind:Upgrade, duration:number, build:(mesh:AddMesh,sparks:AddSparks,root:T.Group)=>Animate):Effect {
  const root=new T.Group();
  const materials:{material:T.MeshBasicMaterial;opacity:number}[]=[];
  let updateSparks:Animate|undefined;
  root.visible=false;
  function material(opacity:number) {
    const glow=new T.MeshBasicMaterial({
      color:upgrades[kind].color,transparent:true,depthWrite:false,opacity,
      blending:T.AdditiveBlending
    });
    materials.push({material:glow,opacity});
    return glow;
  }
  const animate=build((geometry,opacity=1)=>{
    const mesh=new T.Mesh(geometry,material(opacity));
    root.add(mesh);
    return mesh;
  },(count,pose)=>{
    const particles=new T.InstancedMesh(new T.OctahedronGeometry(1),material(.82),count);
    particles.frustumCulled=false;
    root.add(particles);
    const spark=new T.Object3D();
    updateSparks=t=>{
      for(let i=0;i<count;i++){
        pose(spark,i,t);
        spark.updateMatrix();
        particles.setMatrixAt(i,spark.matrix);
      }
      particles.instanceMatrix.needsUpdate=true;
    };
  },root);
  return {root,duration,started:-Infinity,facing:1,update(t){
    const fade=Math.min(1,.26+t*8)*Math.min(1,(1-t)*2.65);
    for(const entry of materials) entry.material.opacity=entry.opacity*fade;
    animate(t);
    updateSparks?.(t);
  }};
}

function rollEffect(kind:'roll'|'ballBoost') {
  return makeEffect(kind,.76,(mesh,sparks,root)=>{
    const arcs=new T.Group();
    root.add(arcs);
    for(let i=0;i<3;i++){
      const arc=mesh(new T.TorusGeometry(.72,.035,5,16,1.42),.94);
      arc.rotation.z=i*TWO_PI/3;
      arcs.add(arc);
    }
    const ring=mesh(new T.TorusGeometry(.54,.014,4,36),.48);
    arcs.add(ring);
    // The full wheel turns as one piece while the sparks peel off.
    sparks(12,(spark,i,t)=>{
      const angle=i*TWO_PI/12-t*3.5;
      const radius=.56+t*(.55+(i%3)*.10);
      spark.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius-.19,.28);
      spark.rotation.z=angle+Math.PI/2;
      spark.scale.set(.043*(1-t),.13*(1-t),.036);
    });
    return t=>{
      arcs.rotation.z=-t*7.5;
      arcs.position.set(0,-.19,.25);
      arcs.scale.setScalar(.76+.57*t);
    };
  });
}

class Helix extends T.Curve<T.Vector3> {
  constructor() { super(); }

  getPoint(t:number,target=new T.Vector3()) {
    const angle=t*TWO_PI*1.25;
    const radius=.70-.19*t;
    return target.set(Math.cos(angle)*radius,1.36*t-.75,Math.sin(angle)*radius);
  }
}

function spinEffect() {
  return makeEffect('spin',.83,(mesh,sparks)=>{
    const curve=new Helix();
    const tail=mesh(new T.TubeGeometry(curve,40,.031,5,false),.90);
    const second=mesh(new T.TubeGeometry(curve,40,.021,5,false),.58);
    sparks(10,(spark,i,t)=>{
      const angle=i*TWO_PI/10+t*8.6;
      const rad=.68+.28*t;
      spark.position.set(Math.cos(angle)*rad,-.65+t*1.75+((i%5)/5)*.49,Math.sin(angle)*rad);
      spark.rotation.z=angle;
      spark.scale.setScalar((.048+(i%3)*.014)*(1-t*.57));
    });
    return t=>{
      const rise=t*.96;
      tail.position.y=second.position.y=rise;
      tail.rotation.y=t*8.6;
      second.rotation.y=tail.rotation.y+Math.PI;
    };
  });
}

function jetEffect() {
  return makeEffect('jet',.72,(mesh,sparks)=>{
    const plumes=[-.30,.15].map(x=>{
      const flame=mesh(new T.ConeGeometry(.15,.83,8).rotateZ(Math.PI),.70);
      const core=mesh(new T.ConeGeometry(.075,.47,7).rotateZ(Math.PI),.97);
      flame.position.set(x,-.57,.14);
      core.position.set(x,-.41,.18);
      return {flame,core};
    });
    sparks(12,(spark,i,t)=>{
      const plume=i%2 ? -.30 : .15;
      const travel=t*(.72+(i%6)*.20);
      spark.position.set(plume+Math.sin(i*3.4)*travel*.33,-.36-travel,.2+Math.cos(i)*.09);
      spark.rotation.z=Math.sin(i)*.27;
      spark.scale.set(.045*(1-t),.12*(1-t*.68),.040);
    });
    return t=>{
      const thrust=(.62+(1-t)*.94)*(.89+.11*Math.cos(t*52));
      for(const {flame,core} of plumes){
        flame.scale.set(.81+.52*t,thrust,1);
        flame.position.y=-.12-.415*thrust;
        core.scale.y=thrust;
        core.position.y=-.12-.235*thrust;
      }
    };
  });
}

function drillEffect() {
  return makeEffect('drill',.80,(mesh,sparks)=>{
    const bit=mesh(new T.ConeGeometry(.28,.65,3).rotateZ(-Math.PI/2),.80);
    const collar=mesh(new T.TorusGeometry(.28,.024,5,18).rotateY(Math.PI/2),.70);
    const wave=mesh(new T.TorusGeometry(.22,.017,5,18).rotateY(Math.PI/2),.68);
    sparks(13,(spark,i,t)=>{
      const angle=i*2.39;
      const travel=t*(.42+(i%5)*.17);
      spark.position.set(.66+travel,.03+Math.sin(angle)*travel*.84,.20+Math.cos(angle)*travel*.55);
      spark.rotation.set(t*10+i,angle,t*4);
      const size=(.07+(i%3)*.025)*(1-t*.80);
      spark.scale.set(size*1.35,size,size*.8);
    });
    return t=>{
      const thrust=Math.sin(t*Math.PI*.85);
      bit.position.set(.46+thrust*.39,.03,.20);
      bit.rotation.x=t*18;
      bit.scale.setScalar(.80+thrust*.36);
      collar.position.set(bit.position.x-.27,.03,.20);
      collar.scale.setScalar(.77+thrust*.53);
      wave.position.set(.66+t*.97,.03,.20);
      wave.scale.set(.8,.65+t*1.55,.65+t*1.55);
    };
  });
}

function pickaxeEffect() {
  return makeEffect('pickaxe',.72,(mesh,sparks)=>{
    const arc=mesh(new T.TorusGeometry(.61,.03,5,20,1.8),.9);
    arc.position.set(.13,.21,.22);
    sparks(10,(spark,i,t)=>{
      const angle=(i/9-.5)*2.1,travel=Math.max(0,t-.27);
      spark.position.set(.62+Math.cos(angle)*travel*.86,.10+Math.sin(angle)*travel*.72,.27);
      spark.rotation.z=angle;
      spark.scale.set(.095*Math.sin(travel*4.3),.038*(1-t),.034);
    });
    return t=>{
      arc.rotation.z=1.6-2.7*T.MathUtils.smoothstep(t,0,.68);
      arc.scale.setScalar(.68+.48*t);
    };
  });
}

function shovelEffect(kind:Upgrade='shovel') {
  return makeEffect(kind,.73,(_mesh,sparks)=>{
    sparks(12,(spark,i,t)=>{
      const arc=Math.sin(t*Math.PI);
      spark.position.set(.13+(i%6-2.5)*.23*t,-.68+arc*(.54+i%3*.21),.27);
      spark.rotation.z=i+t*7;
      spark.scale.setScalar(.074*(1-t)*Math.min(1,t*12));
    });
    return ()=>{};
  });
}

function grappleEffect() {
  return makeEffect('grapple',.82,(mesh,sparks)=>{
    const rope=mesh(new T.CylinderGeometry(.018,.018,1,6),.82);
    const hook=mesh(new T.TorusGeometry(.20,.037,5,16,Math.PI*1.5),.94);
    const angle=Math.PI*.34;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    hook.rotation.z=angle-.55;
    rope.rotation.z=angle-Math.PI/2;
    sparks(8,(spark,i,t)=>{
      const spread=i*TWO_PI/8,burst=Math.max(0,t-.4);
      spark.position.set(dx*1.47+Math.cos(spread)*burst,dy*1.47+Math.sin(spread)*burst,.25);
      spark.scale.setScalar(.055*Math.sin(Math.PI*Math.min(1,burst/.6)));
    });
    return t=>{
      const length=.32+1.15*(T.MathUtils.smoothstep(t,0,.4)-T.MathUtils.smoothstep(t,.55,1));
      rope.scale.y=length;
      rope.position.set(dx*length*.5,dy*length*.5,.25);
      hook.position.set(dx*length,dy*length,.25);
    };
  });
}

function gravityBootsEffect() {
  return makeEffect('gravityBoots',.78,(mesh,sparks)=>{
    const soles=[-.24,.24].map(x=>{
      const sole=mesh(new T.BoxGeometry(.31,.09,.19),.9);
      sole.position.x=x;
      return sole;
    });
    const ring=mesh(new T.TorusGeometry(.44,.018,5,24).rotateX(Math.PI/2),.7);
    ring.position.y=-.63;
    sparks(8,(spark,i,t)=>{
      const travel=Math.max(0,t-.4), angle=i*TWO_PI/8;
      spark.position.set(Math.cos(angle)*(.36+travel),-.63+travel*.25,Math.sin(angle)*(.36+travel));
      spark.scale.setScalar(.046*Math.sin(Math.PI*Math.min(1,travel/.6)));
    });
    return t=>{
      const drop=T.MathUtils.smoothstep(t,0,.43);
      for(const sole of soles) sole.position.y=.12-drop*.71;
      ring.scale.setScalar(.45+1.6*T.MathUtils.smoothstep(t,.43,1));
    };
  });
}

export class PickupEffects {
  readonly group=new T.Group();
  private readonly flights=new Set<Animation>();
  private readonly gold:{x:number;y:number;source:GoldSource}[]=[];
  private readonly effects={bow:shovelEffect('bow'),bombs:shovelEffect('bombs'),roll:rollEffect('roll'),ballBoost:rollEffect('ballBoost'),spin:spinEffect(),jet:jetEffect(),pickaxe:pickaxeEffect(),shovel:shovelEffect(),
    drill:drillEffect(),grapple:grappleEffect(),gravityBoots:gravityBootsEffect()};
  private readonly all=Object.values(this.effects);

  constructor() {
    this.group.add(...this.all.map(effect=>effect.root));
  }

  play(kind:Upgrade,time:number,facing:number) {
    const effect=this.effects[kind];
    effect.started=time;
    effect.facing=facing;
    effect.root.visible=true;
  }

  // The first Expedition chest can also be what makes the purse visible.
  // Wait for that frame's HUD layout and camera before projecting the reward.
  queueGold(p:{x:number;y:number},source:GoldSource){
    this.gold.push({x:p.x,y:p.y,source});
  }

  launchGold(camera:T.Camera,canvas:HTMLCanvasElement,slot:HTMLElement,offset:number){
    if(!this.gold.length)return;
    const view=canvas.getBoundingClientRect();
    for(const drop of this.gold){
      const p=new T.Vector3(drop.x,drop.y+offset,.6).project(camera);
      this.flyToSlot(drop.source,slot,
        view.left+(1+p.x)*view.width/2,view.top+(1-p.y)*view.height/2);
    }
    this.gold.length=0;
  }

  flyToSlot(kind:Upgrade|'key'|'relic'|'life'|'container'|'ore'|GoldSource,slot:HTMLElement,x:number,y:number,{sprite,glow,flightMs}:FlightOptions={}) {
    const icon=slot.querySelector<HTMLCanvasElement>('canvas.better-tool') ?? slot.querySelector('canvas');
    if(!icon) return;
    const bounds=icon.getBoundingClientRect();
    if(!bounds.width) return;
    const coins=kind==='chest' || kind==='cache' || kind==='boss';
    const duration=flightMs ?? (kind==='boss' ? 960 : coins ? 670 : kind==='container' ? 1240 : kind==='ore' ? 510 : kind==='life' ? 450 : 820);
    const count=kind==='chest' ? 5 : coins ? 3 : 1;
    const stagger=kind==='boss' ? 35 : 65;
    const color=coins ? '#ffb52e' : kind==='ore' ? glow : kind==='life' || kind==='container' ? '#ff354d' :
      kind==='key' || kind==='relic' ? '#ffd34d' : upgrades[kind].color;
    const dx=x-bounds.left-bounds.width/2,dy=y-bounds.top-bounds.height/2;
    const lift=Math.min(104,Math.max(0,y-40)*.28);
    const size=coins ? 1.35 : kind==='ore' ? 1.65 : kind==='life' ? 1 : T.MathUtils.clamp(48/bounds.width,1.25,3);
    const image=sprite ?? icon;
    for(let i=0;i<count;i++){
      // The slot stays filled while the sprites fly above the stage.
      const copy=document.createElement('canvas');
      copy.width=image.width;copy.height=image.height;
      copy.getContext('2d')!.drawImage(image,0,0);
      copy.className=coins || kind==='ore' ? 'pickup-flight ore-flight' : 'pickup-flight';
      if(kind==='container')copy.style.zIndex='9';
      copy.setAttribute('aria-hidden','true');
      Object.assign(copy.style,{left:bounds.left+'px',top:bounds.top+'px',
        width:bounds.width+'px',height:bounds.height+'px',color});
      document.body.append(copy);
      const spread=(i-(count-1)/2)*bounds.width*(kind==='boss'?3.5:1.35);
      const frames=Array.from({length:31},(_,j)=>{
        const t=j/30,travel=T.MathUtils.smoothstep(t,kind==='boss' ? .42 : kind==='container' ? .34 : coins ? .22 : .08,1);
        const arc=Math.sin(travel*Math.PI);
        const scale=T.MathUtils.lerp(size,1,travel)*(.52+.48*T.MathUtils.smoothstep(t,0,.14));
        const turn=kind==='ore' || coins ? 0 : Math.sign(dx)*arc*16;
        const fan=coins ? T.MathUtils.smoothstep(t,0,kind==='boss' ? .42 : .26)*(1-travel) : 0;
        const tx=dx*(1-travel)+spread*fan;
        const rise=kind==='boss' ? Math.sin(Math.PI*Math.min(1,t/.42))*Math.min(lift,42) :
          kind==='container' ? Math.min(lift,58)*T.MathUtils.smoothstep(t,0,.24)*(1-travel) : 0;
        const ty=dy*(1-travel)-lift*arc-fan*Math.min(lift,64-Math.abs(spread)*.35)-rise;
        return {transform:`translate(${tx}px,${ty}px) rotate(${turn}deg) scale(${scale})`,opacity:coins && j===0 ? 0 : 1};
      });
      this.track(copy.animate(frames,{duration,delay:i*stagger,fill:'backwards'}),copy);
    }
    const pulse=slot.animate([
      {filter:'brightness(1)'},
      {filter:'brightness(1.9)',offset:.25},
      {filter:'brightness(1)'}
    ],{delay:(count-1)*stagger+duration,duration:240});
    this.track(pulse);
  }

  private track(flight:Animation,copy?:HTMLCanvasElement){
    this.flights.add(flight);
    flight.onfinish=flight.oncancel=()=>{
      copy?.remove();
      this.flights.delete(flight);
    };
  }

  update(time:number,x:number,y:number) {
    this.group.position.set(x,y,1.17);
    for(const effect of this.all) {
      if(!effect.root.visible) continue;
      const t=(time-effect.started)/effect.duration;
      if(t>=1){effect.root.visible=false;continue;}
      effect.root.scale.x=effect.facing;
      effect.update(t);
    }
  }

  clear() {
    this.gold.length=0;
    for(const animation of this.flights) animation.cancel();
    this.flights.clear();
    for(const effect of this.all) effect.root.visible=false;
  }
}
