import * as T from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game, DRILL_COOLDOWN_SECONDS, LAVA_BURN_TICKS, OXYGEN_SECONDS, STEP } from './game.ts';
import { MAX_ROPE_BENDS } from './grapple.ts';
import { Material, WIDTH, HEIGHT, SHELF, SPAWN } from './cave.ts';
import { CRATE_HALF, CRATE_LAVA_BURN_SECONDS, type Crate } from './crates.ts';
import { cavern, crateGeometry, facetMaterial, geology, glow, glowTexture, idleSpeechBubble, LIQUID_FRONT, liquidGeometry, miner, noise, strata, terrainMaterial } from './art.ts';
import { fluidPatches, waterCrossing, type FluidSurface } from './fluid-surface.ts';
import { WaterRipples } from './water-ripples.ts';
import { WaterBubbles } from './water-bubbles.ts';
import { RenderScale } from './render-scale.ts';
import { gearModel, grappleModels, heatedDrillModel, pickupMarker } from './gear-art.ts';
import { PickupEffects } from './pickup-effects.ts';
import { lavaBurnEffect } from './lava-burn.ts';
import { pickaxeAim, toolAim, type AimMode, type ToolAim } from './tool-aim.ts';
import { upgrades, type Equipment, type Tool, type Upgrade } from './upgrades.ts';
import { WalkCycle } from './walk-cycle.ts';
import { IdleAnimation } from './idle-animation.ts';

const stage=document.querySelector<HTMLElement>('#stage')!;
const loading=document.querySelector<HTMLElement>('#loading')!;
const canvas=document.querySelector<HTMLCanvasElement>('#cave')!;
const status=document.querySelector<HTMLElement>('#status')!;
const label=document.querySelector<HTMLElement>('#objective-label')!;
const objective=document.querySelector<HTMLElement>('#objective')!;
const HANDS_STRIKE_TICK=5;
const PICKAXE_STRIKE_TICK=7;
const PICKAXE_WINDUP_END=4;
const PICKAXE_FOLLOW_THROUGH_END=10;
const SWING_TICKS=14;
const TOOL_KEYS:Record<string,Tool>={Digit1:'hands',Digit2:'pickaxe',Digit3:'drill',Digit4:'grapple'};
const WALK_ARM_SWING:Record<Tool,number>={hands:Math.PI*.295,pickaxe:Math.PI/4,grapple:Math.PI/6,drill:Math.PI/12};
const WALK_ARM_RATE:Record<Tool,number>={hands:1,pickaxe:.90,grapple:1,drill:.86};
const WHEEL_STEP=36;
const DOWN_DOUBLE_TAP_MS=300;
const AIM_MODE_STORAGE='basalt-hollow-aim-mode';
const CAMERA_LIFT=5;
const CAMERA_DISTANCE=35;
const WATER_TINT_OFFSET=1.12;
type ToolTarget = {x:number;y:number;crate?:Crate};
type CrateVisual = {mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;fire?:ReturnType<typeof lavaBurnEffect>};
type Aim = ToolAim;

function sameDirection(a:Aim['direction'], b:Aim['direction']) {
  return Math.abs(a.x-b.x)<.001 && Math.abs(a.y-b.y)<.001;
}

function pickaxeArmAngle(tick:number,strike:number,resting:number) {
  // An upward strike starts closer to the old windup angle. Reach farther
  // behind the head to give the overhead swing and its trail a full arc.
  const overhead=T.MathUtils.smoothstep(strike,0,Math.PI/2);
  const windup=2.4+overhead*1.1, followThrough=strike-(.52+overhead*.24);
  if(tick<PICKAXE_WINDUP_END) return T.MathUtils.lerp(resting,windup,T.MathUtils.smoothstep(tick,0,2.5+overhead*.75));
  if(tick<PICKAXE_STRIKE_TICK) {
    const t=(tick-PICKAXE_WINDUP_END)/(PICKAXE_STRIKE_TICK-PICKAXE_WINDUP_END);
    return T.MathUtils.lerp(windup,strike,t*t);
  }
  if(tick<PICKAXE_FOLLOW_THROUGH_END) {
    const t=(PICKAXE_FOLLOW_THROUGH_END-tick)/(PICKAXE_FOLLOW_THROUGH_END-PICKAXE_STRIKE_TICK);
    return T.MathUtils.lerp(followThrough,strike,t*t);
  }
  return T.MathUtils.lerp(followThrough,resting,T.MathUtils.smoothstep(tick,PICKAXE_FOLLOW_THROUGH_END,SWING_TICKS));
}

function finishLoading() {
  loading.hidden=true;
  stage.removeAttribute('data-loading');
}

async function start() {
  await RAPIER.init();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-16,16,10,-10,.1,110);
  const backdrop=cavern();
  backdrop.renderOrder=1; // Let foreground rock occlude the overlapping ridges first.
  scene.add(backdrop,new T.HemisphereLight(0xffeed4,0x6d8486,2.1));
  const keyLight=new T.DirectionalLight(0xffdfa9,2.2);
  keyLight.position.set(-5,12,8);scene.add(keyLight);
  let seed=1479;
  let game=new Game(seed);
  let priorPosition=game.player.translation(),priorFoot=game.footOffset;
  const terrain=new T.Group(), rockSurface=terrainMaterial();
  const sections=new Map<number,T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>>();
  const ripples=new WaterRipples();
  const water=new T.Mesh(new T.BufferGeometry(),ripples.material);
  const waterTint=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.57,depthWrite:false
  }));
  // Move the water's front face toward the camera along its sightline.
  // It can tint the miner in front of it while keeping the same waterline.
  waterTint.position.set(0,WATER_TINT_OFFSET*CAMERA_LIFT/CAMERA_DISTANCE,WATER_TINT_OFFSET);
  waterTint.renderOrder=4;
  const bubbles=new WaterBubbles(),mouth=new T.Vector3();
  bubbles.mesh.position.copy(waterTint.position);
  const lava=new T.Mesh(new T.BufferGeometry(),facetMaterial);
  const lavaTint=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.76,depthWrite:false
  }));
  lavaTint.position.copy(waterTint.position);
  lavaTint.renderOrder=waterTint.renderOrder;
  lavaTint.visible=false;
  let waterSurfaces:FluidSurface[]=[];
  let nextSplash=0,nextBubble=0;
  let lavaInView=false;
  lava.onAfterRender=()=>{lavaInView=true;};
  let waterRevision=-1,lavaRevision=-1;
  const avatar=miner();
  const walkCycle=new WalkCycle();
  const idleAnimation=new IdleAnimation(),speechBubble=idleSpeechBubble();
  scene.add(speechBubble.sprite);
  const shoulder=new T.Vector3();
  const crateMeshes=new Map<Crate,CrateVisual>();
  const woodenCrate=crateGeometry(CRATE_HALF);
  const unburnedWood=new T.Color(0xffffff),charredWood=new T.Color(0x302a31);
  function removeCrateVisual({mesh,fire}:CrateVisual) {
    scene.remove(mesh);
    if(fire) {
      fire.dispose();
      mesh.material.dispose();
    }
  }
  const carryGrips=new T.InstancedMesh(new T.BoxGeometry(.15,.125,.11),
    new T.MeshStandardMaterial({color:0xd8ad86,roughness:.88}),2);
  carryGrips.frustumCulled=false;
  scene.add(carryGrips);
  const texture=glowTexture();
  const markers=game.pickups.map(p=>pickupMarker(p.kind,texture));
  const pickupEffects=new PickupEffects();
  const lavaBurn=lavaBurnEffect(texture);
  const rollBall=gearModel('roll'),pack=gearModel('jet');
  const heatedDrill=heatedDrillModel(texture),bit=heatedDrill.group;
  const {launcher,hook}=grappleModels();
  const rope=new T.InstancedMesh(new T.CylinderGeometry(.026,.026,1,6),
    new T.MeshBasicMaterial({color:0xe1b77c}),MAX_ROPE_BENDS+1);
  rope.frustumCulled=false;
  rope.instanceMatrix.setUsage(T.DynamicDrawUsage);
  rope.count=0;
  const ropeGrip=new T.Vector3(),ropeScale=new T.Vector3();
  const hookFlash=glow(texture,0xffd393,1,1,0,0,1.43,0);
  hookFlash.visible=hook.visible=launcher.visible=false;
  let hookImpactTime=-Infinity;
  const exhaust=glow(texture,0x68dbef,.45,1.3,0,0,0,.9);
  scene.add(...markers,rollBall,pickupEffects.group,lavaBurn.group,rope,hook,hookFlash);
  avatar.torso.add(pack,exhaust);
  avatar.grip.add(bit,launcher);
  pack.position.set(-.28,.26,-.04);
  pack.scale.setScalar(.68);
  exhaust.position.set(-.28,-.35,.05);
  bit.position.x=.25;
  const loadout=document.querySelector<HTMLElement>('#loadout')!;
  const slots=new Map<Upgrade,HTMLElement>();
  const fuel=document.querySelector<HTMLElement>('#fuel')!;
  const tank=document.querySelector<HTMLMeterElement>('#tank')!;
  const oxygen=document.querySelector<HTMLElement>('#oxygen')!;
  const air=document.querySelector<HTMLMeterElement>('#air')!;
  const touchJump=document.querySelector<HTMLButtonElement>('#touch-jump')!;
  const touchTool=document.querySelector<HTMLButtonElement>('#touch-tool')!;
  const toolButtons=document.querySelectorAll<HTMLButtonElement>('[data-tool]');
  const pickaxeButton=document.querySelector<HTMLButtonElement>('[data-tool="pickaxe"]')!;
  const drillButton=document.querySelector<HTMLButtonElement>('[data-tool="drill"]')!;
  const grappleButton=document.querySelector<HTMLButtonElement>('[data-tool="grapple"]')!;
  const drillHeatMeter=document.querySelector<HTMLElement>('#drill-heat')!;
  const nearest=document.querySelector<HTMLElement>('#nearest')!;
  const touchGear=document.querySelectorAll<HTMLButtonElement>('[data-gear]');
  const touch=window.matchMedia('(pointer:coarse)').matches;
  const touchHints={roll:'Double-tap Down to roll. Tap Up to stand.',spin:'Move as you tap Jump to spin.',
    jet:'Hold Fly to thrust. Land and release to refuel.',pickaxe:'Aim with the direction buttons and tap Dig.',
    drill:'Aim with the direction buttons and hold Drill.',
    grapple:'Aim with the direction buttons and tap Hook. Use Up and Down to adjust the rope.',
    gravityBoots:upgrades.gravityBoots.hint};
  const pickupHint=(kind:Upgrade)=>touch ? touchHints[kind] : upgrades[kind].hint;
  const touchKeys={roll:'Down ×2',spin:'Move + Jump',jet:'Fly',pickaxe:'Loadout',drill:'Loadout',grapple:'Loadout',gravityBoots:''};
  for(const {kind} of game.pickups) {
    const info=upgrades[kind], slot=document.createElement('span');
    slot.className='gear-slot';
    slot.style.setProperty('--tint',info.color);
    slot.textContent=info.name;
    const key=document.createElement('small');
    key.textContent=touch ? touchKeys[kind] : info.key; key.hidden=true;
    slot.append(key); loadout.append(slot); slots.set(kind,slot);
  }
  const poolGlow=glow(texture,0xf57836,13,6,26,SHELF-.2,.82,.39);
  const lamp=glow(texture,0xffdb91,1.3,1.3,0,0,0,.68);
  avatar.head.add(lamp);
  lamp.position.set(.24,.34,.38);
  scene.add(terrain,water,waterTint,bubbles.mesh,lava,lavaTint,avatar.group,poolGlow,
    glow(texture,0x90d5bb,17,14,9,SHELF+6,-9,.22),
    glow(texture,0xffbb69,2.0,2.5,26,SHELF+1.3,-2,.2));
  const bracketPoints:number[]=[];
  for(const [x,y] of [[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]]) {
    bracketPoints.push(x*.94,y*.94,0,x*.58,y*.94,0,x*.94,y*.94,0,x*.94,y*.58,0);
  }
  const bracketGeom=new T.BufferGeometry();
  bracketGeom.setAttribute('position',new T.Float32BufferAttribute(bracketPoints,3));
  const reticle=new T.LineSegments(bracketGeom,new T.LineBasicMaterial({color:0xffe2a8}));scene.add(reticle);
  // A drill sweep fits inside a four-by-four box of tile centers.
  const tileGizmos=new T.InstancedMesh(new T.RingGeometry(.62,.68,4,1,Math.PI/4),
    new T.MeshBasicMaterial({depthTest:false,depthWrite:false}),16);
  tileGizmos.frustumCulled=false;
  tileGizmos.renderOrder=10;
  tileGizmos.visible=false;
  const targetColor=new T.Color(0xffdf8f),extraColor=new T.Color(0x74edff);
  const cornerGuideColor=new T.Color(0xa78852);
  for(let i=0;i<tileGizmos.count;i++) tileGizmos.setColorAt(i,i===0 ? targetColor : extraColor);
  scene.add(tileGizmos);
  const bevelGeometry=new T.BufferGeometry().setFromPoints([
    new T.Vector3(.5,0,0),new T.Vector3(.5,.5,0),new T.Vector3(0,.5,0)
  ]);
  const bevelMaterial=new T.LineBasicMaterial({color:extraColor,depthTest:false,depthWrite:false});
  const bevelGizmos=Array.from({length:2},()=>{
    const outline=new T.LineLoop(bevelGeometry,bevelMaterial);
    outline.visible=false;
    outline.renderOrder=10;
    scene.add(outline);
    return outline;
  });
  const moteCount=18;
  const motes=new T.InstancedMesh(new T.OctahedronGeometry(.034),new T.MeshBasicMaterial({color:0xffbd64}),moteCount);
  motes.boundingSphere=new T.Sphere(new T.Vector3(26,SHELF+.7,.8),4.3);
  const fragments=new T.InstancedMesh(new T.BoxGeometry(.09,.08,.08),new T.MeshBasicMaterial(),256);
  fragments.frustumCulled=false;
  const smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:texture,transparent:true,opacity:.74,depthWrite:false,side:T.DoubleSide
  }),96);
  const normalSmokeColor=new T.Color(0xd5dbd2),overheatedSmokeColor=new T.Color(0x121216);
  const skidDustColor=new T.Color(0xd7beb0);
  smoke.frustumCulled=false;
  smoke.count=0;
  smoke.instanceMatrix.setUsage(T.DynamicDrawUsage);
  smoke.setColorAt(0,normalSmokeColor);
  smoke.instanceColor!.setUsage(T.DynamicDrawUsage);
  scene.add(motes,fragments,smoke);
  const transform=new T.Matrix4(),scale=new T.Vector3();
  const smokeOrigin=new T.Vector3();
  const puffs:{x:number;y:number;z:number;vx:number;vy:number;age:number;life:number;size:number;color:T.Color}[]=[];
  const debrisColor=new T.Color(0xdfa877),steamColor=new T.Color(0xabcbc8),splashColor=new T.Color(0xa6eff1);
  const woodColor=new T.Color(0xbf8048);
  const sparkColors=[new T.Color(0xfff1b3),new T.Color(0xffa343)];
  const pickSparkColors=[new T.Color(0xfffcf2),new T.Color(0xffdc83),new T.Color(0xff9a3e)];
  const pickFlash=glow(texture,0xffcf77,.95,.95,0,0,1.46,0);
  pickFlash.visible=false;
  scene.add(pickFlash);
  let pickFlashLife=0;
  const drillDust=new T.Color(0xb9b1a1);
  const rockColors=Object.fromEntries(Object.entries(strata).map(([material,color])=>
    [material,[.8,1.3,1.75].map(light=>new T.Color(color).multiplyScalar(light))]));
  const bursts:{x:number;y:number;z:number;vx:number;vy:number;life:number;angle:number;
    color:T.Color;gravity:number;stretch:number;size?:number;spin?:number}[]=[];
  function burst(x:number,y:number,kind:'earth'|'steam'|'wood') {
    const color=kind==='steam' ? steamColor : kind==='wood' ? woodColor : debrisColor;
    for(let i=0;i<(kind==='wood' ? 16 : 8) && bursts.length<fragments.instanceMatrix.count;i++) {
      bursts.push({x,y,z:kind==='wood' ? 1.2 : 1,color,gravity:kind==='steam' ? 1.3 : 9,stretch:kind==='wood' ? 2 : 1,
        angle:Math.random()*Math.PI,vx:(Math.random()-.5)*(kind==='wood' ? 6 : 3),
        vy:1.6+Math.random()*2.5,life:.45+Math.random()*.2});
    }
  }

  function shatterTile(x:number,y:number,material:number) {
    x+=.5;
    y+=.5;
    const colors=rockColors[material];
    for(let i=0;i<6 && bursts.length<fragments.instanceMatrix.count;i++) {
      const ox=(i%3-1)*.25+(Math.random()-.5)*.11;
      const oy=(Math.floor(i/3)-.5)*.39+(Math.random()-.5)*.11;
      bursts.push({x:x+ox,y:y+oy,z:.95+Math.random()*.22,color:colors[i%colors.length],
        vx:ox*9+(Math.random()-.5)*1.2,vy:1.75+oy*4+Math.random()*1.7,gravity:10,
        angle:(Math.random()-.5)*1.3,spin:(Math.random()-.5)*11,life:.46+Math.random()*.26,
        size:1.8+Math.random()*1.25,stretch:.80+Math.random()*.5});
    }
  }
  game.cave.onTileBroken=shatterTile;

  function pickaxeSparks(x:number,y:number) {
    const p=game.player.translation(),dx=x-p.x,dy=y-p.y;
    const distance=Math.hypot(dx,dy);
    if(distance<.001) return;
    const dir={x:dx/distance,y:dy/distance};
    // The terrain collider still represents the face before the strike.
    const hit=game.physics.castRay(new RAPIER.Ray(p,dir),distance,true,
      RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,game.player);
    const travel=hit?.timeOfImpact ?? Math.max(0,distance-.32);
    const contactX=p.x+dir.x*travel,contactY=p.y+dir.y*travel;
    pickFlash.position.set(contactX,contactY,1.46);
    pickFlashLife=.12;
    const back=Math.atan2(-dy,-dx);
    for(let i=0;i<12 && bursts.length<fragments.instanceMatrix.count;i++) {
      const angle=back+(i/11-.5)*3.2+(Math.random()-.5)*.24;
      const speed=2.7+Math.random()*4.6;
      const vx=Math.cos(angle)*speed,vy=Math.sin(angle)*speed;
      bursts.push({x:contactX,y:contactY,z:1.43,vx,vy,color:pickSparkColors[i%3],
        angle:Math.atan2(-vx,vy),spin:0,gravity:8,life:.17+Math.random()*.15,
        size:.85+Math.random()*.42,stretch:3.4+Math.random()*2.2});
    }
  }

  function drillSparks(x:number,y:number,dx:number,dy:number) {
    for(let i=0;i<7 && bursts.length<fragments.instanceMatrix.count;i++) {
      const dust=i>=5;
      const speed=1.25+Math.random()*1.8;
      const spread=(1.8+Math.random()*3.8)*(i%2===0 ? -1 : 1);
      const vx=-dx*speed-dy*spread,vy=-dy*speed+dx*spread+.65;
      bursts.push({x,y,z:1.42,vx,vy,color:dust ? drillDust : sparkColors[i%2],
        angle:Math.atan2(-vx,vy),spin:0,gravity:dust ? 3 : 11,
        life:dust ? .31+Math.random()*.15 : .22+Math.random()*.10,
        size:dust ? 1.1 : 1.02,stretch:dust ? 1 : 3.3});
    }
  }

  function skidDust(x:number,y:number,angle:number,speed:number) {
    const strength=Math.abs(speed),direction=Math.sign(speed),slope=Math.tan(angle);
    for(let i=0;i<Math.ceil(strength*.9) && puffs.length<smoke.instanceMatrix.count;i++) {
      const offset=(Math.random()-.5)*.12;
      const vx=-direction*(.7+Math.random()*1.5+strength*.26);
      puffs.push({x:x+offset,y:y+.11+offset*slope,z:1.28,vx,vy:vx*slope+.35+Math.random()*.95,
        age:0,life:.27+Math.random()*.21,size:.52+strength*.045+Math.random()*.4,color:skidDustColor});
    }
  }

  function updatePuffs(dt:number) {
    smoke.count=0;
    for(let i=puffs.length-1;i>=0;i--) {
      const puff=puffs[i];
      puff.age+=dt;
      if(puff.age>=puff.life) {puffs.splice(i,1);continue;}
      puff.x+=puff.vx*dt;
      puff.y+=puff.vy*dt;
      const t=puff.age/puff.life;
      const size=puff.size*(.26+.54*t)*Math.min(1,(1-t)*4);
      transform.makeScale(size,size,1).setPosition(puff.x,puff.y,puff.z);
      smoke.setColorAt(smoke.count,puff.color);
      smoke.setMatrixAt(smoke.count++,transform);
    }
    smoke.visible=smoke.count>0;
    if(smoke.visible) {
      smoke.instanceMatrix.needsUpdate=true;
      smoke.instanceColor!.needsUpdate=true;
    }
  }

  function splash(x:number,y:number,cap:number,entering:boolean,vx:number,vy:number) {
    ripples.add(x,y,cap,time);
    const speed=Math.min(1,Math.hypot(vx,vy)/12),count=entering?9:6;
    for(let i=0;i<count && bursts.length<fragments.instanceMatrix.count;i++) {
      const spread=2*i/(count-1)-1;
      bursts.push({x:x+spread*.15,y:y+.025,z:.64,color:splashColor,gravity:10,stretch:1.55,
        angle:-spread*.7,vx:vx*.18+spread*(1.45+1.45*speed),
        vy:1.7+Math.random()*(1.15+1.6*speed),life:.34+Math.random()*.16});
    }
  }

  let focus=SPAWN.x+1, focusY=SPAWN.y+1.5, halfWidth=18;
  function placeCamera() {
    backdrop.position.set((focus-18.4)*.7,focusY-6.35,0);
    camera.position.set(focus,focusY+CAMERA_LIFT,CAMERA_DISTANCE);
    camera.lookAt(focus,focusY,0);camera.updateMatrixWorld();
  }
  const resolution=new RenderScale();
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h;
    if(!w || !h) return;
    const halfHeight=Math.max(6.7,Math.min(11.5,17.4/aspect));
    halfWidth=halfHeight*aspect;
    Object.assign(camera,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
    camera.updateProjectionMatrix();placeCamera();
    const ratio=resolution.pixelRatio(w,h,window.devicePixelRatio);
    if(canvas.width!==Math.floor(w*ratio) || canvas.height!==Math.floor(h*ratio))
      renderer.setDrawingBufferSize(w,h,ratio);
  }
  new ResizeObserver(resize).observe(canvas);resize();

  const held=new Set<string>(),raycaster=new T.Raycaster();
  const useKeys=['KeyE','ControlLeft','ControlRight'];
  const pointer=new T.Vector2(),hit=new T.Vector3(),facePlane=new T.Plane(new T.Vector3(0,0,1),-.66);
  const aimModeButton=document.querySelector<HTMLButtonElement>('#aim-mode')!;
  const aimModeLabel=aimModeButton.querySelector('span')!;
  const aimTilesButton=document.querySelector<HTMLButtonElement>('#aim-tiles')!;
  let showAimTiles=false;
  aimTilesButton.onclick=()=>{
    showAimTiles=!showAimTiles;
    aimTilesButton.setAttribute('aria-pressed',String(showAimTiles));
  };
  let aimMode:AimMode='keyboard';
  try { if(localStorage.getItem(AIM_MODE_STORAGE)==='mouse') aimMode='mouse'; } catch { /* Storage is optional. */ }
  let pointerKnown=false,pressed=false,seenRevision=-1,flowFrame=0,time=0,last=0,acc=0,lastPhase=-1,messageUntil=0;
  let drillMouseMoved=false;
  let nextDrillSparks=0,nextDrillSmoke=0,drillSpinUntil=0;
  let nextSkidDust=0;
  let lastDownTap=-Infinity,crouchBlend=0,hipAdjustment=0;
  let tool:Tool='hands', drillTap=false,handPressHandled=false;
  let pendingEquip:Equipment|null=null;
  let swing:{target:ToolTarget|null;aim:Aim;facing:number;angle:number;tick:number;strikeTick:number} | undefined;
  let queuedAim:Aim|undefined;
  let lastSolid=game.cave.solid.slice();
  function itemUseHeld() { return pressed || useKeys.some(code=>held.has(code)); }
  function clearToolInput() {
    pressed=drillTap=false;
    for(const code of useKeys) held.delete(code);
    held.delete('KeyX');
  }
  function downHeld() {
    return held.has('KeyS')||held.has('ArrowDown');
  }
  function verticalMovement() {
    return Number(held.has('KeyW')||held.has('ArrowUp'))-Number(downHeld());
  }
  function horizontalMovement() {
    return Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
  }
  function mouseDirection(p:{x:number;y:number}) {
    if(!pointerKnown) return undefined;
    raycaster.setFromCamera(pointer,camera);
    if(!raycaster.ray.intersectPlane(facePlane,hit)) return undefined;
    const x=hit.x-p.x,y=hit.y-p.y,length=Math.hypot(x,y);
    return length>.001 ? {x:x/length,y:y/length} : undefined;
  }
  function readToolAim(p=game.player.translation(),axis=horizontalMovement(),vertical=verticalMovement()):Aim {
    const pointerAim=aimMode==='mouse' ? mouseDirection(p) : undefined;
    return toolAim(aimMode,axis,vertical,game.facing,held.has('AltLeft') || held.has('AltRight'),pointerAim);
  }
  function updateAimModeButton() {
    const mouse=aimMode==='mouse';
    aimModeButton.setAttribute('aria-pressed',String(mouse));
    aimModeLabel.textContent=mouse ? 'Mouse aim' : 'Keyboard aim';
    aimModeButton.title=mouse ? 'Mouse aim. Click to switch to keyboard aim.' :
      'Keyboard aim. Hold Alt to backpedal. Click to switch to mouse aim.';
  }
  aimModeButton.onclick=()=>{
    aimMode=aimMode==='keyboard' ? 'mouse' : 'keyboard';
    try { localStorage.setItem(AIM_MODE_STORAGE,aimMode); } catch { /* Storage is optional. */ }
    swing=queuedAim=undefined;
    idleAnimation.cancel();
    clearToolInput();
    updateAimModeButton();
    canvas.focus({preventScroll:true});
  };
  updateAimModeButton();
  function updateDrillHeatHud() {
    if(drillButton.disabled) return;
    const percent=game.drillHeatFraction*100;
    const heat=String(game.drillCoolingDown ? Math.ceil(percent) : Math.floor(percent));
    if(drillHeatMeter.getAttribute('aria-valuenow')!==heat) {
      drillHeatMeter.setAttribute('aria-valuenow',heat);
      drillHeatMeter.style.setProperty('--heat-fill',`${heat}%`);
    }
    const title=game.drillCoolingDown ? `Drill cooling down · ${heat}% heat remaining` : `Drill (3) · Heat ${heat}%`;
    if(drillButton.title!==title) drillButton.title=title;
  }
  function updateToolHud() {
    for(const button of toolButtons) {
      const kind=button.dataset.tool as Tool;
      button.disabled=kind!=='hands' && !game.owned.has(kind);
      button.setAttribute('aria-pressed',String(kind===tool));
    }
    pickaxeButton.title=pickaxeButton.disabled ? 'Find the pickaxe pickup to unlock' : 'Pickaxe (2)';
    drillButton.toggleAttribute('data-cooling',game.drillCoolingDown);
    drillHeatMeter.hidden=drillButton.disabled;
    if(drillButton.disabled) drillButton.title='Find the Drill pickup to unlock';
    grappleButton.title=grappleButton.disabled ? 'Find the grappling hook pickup to unlock' :
      'Grappling hook (4) · Ctrl, E, or left-click to fire or release · Up and Down to adjust the rope';
    updateDrillHeatHud();
    updateToolAction();
  }
  function updateToolAction() {
    const action=tool==='hands' ? game.crates.carried ? 'Drop' : 'Use hands' :
      tool==='drill' ? game.drillCoolingDown ? 'Cooling…' : 'Drill' :
      tool==='grapple' ? game.grapple.deployed ? 'Release' : 'Hook' : 'Dig';
    if(touchTool.textContent!==action) touchTool.textContent=action;
  }
  function dropCrate() {
    const dropped=game.crates.drop(game.player,game.facing);
    if(dropped) {
      updateToolHud();
      status.textContent='';
      messageUntil=0;
    }
    else {
      status.textContent='There’s no room to put the crate down.';
      messageUntil=time+1.6;
    }
    return dropped;
  }
  function selectTool(next:Tool) {
    if(next===tool) return true;
    if(next!=='hands' && !game.owned.has(next)) return false;
    if(game.crates.carried && !dropCrate()) return false;
    game.grapple.release();
    idleAnimation.cancel();
    pendingEquip=null;
    tool=next;swing=queuedAim=undefined;
    drillSpinUntil=nextDrillSmoke=0;
    clearToolInput();
    updateToolHud();
    return true;
  }
  for(const button of toolButtons) button.onclick=()=>selectTool(button.dataset.tool as Tool);
  let wheelDistance=0,lastWheel=-Infinity;
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey || e.metaKey || !e.deltaY || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
    e.preventDefault();
    const direction=Math.sign(e.deltaY);
    if(e.timeStamp-lastWheel>160 || wheelDistance*direction<0) wheelDistance=0;
    lastWheel=e.timeStamp;
    wheelDistance+=e.deltaMode===WheelEvent.DOM_DELTA_PIXEL ? e.deltaY : direction*WHEEL_STEP;
    if(Math.abs(wheelDistance)<WHEEL_STEP) return;
    wheelDistance=0;
    const available=Array.from(toolButtons).filter(button=>!button.disabled);
    const current=available.findIndex(button=>button.dataset.tool===tool);
    const next=(current+direction+available.length)%available.length;
    selectTool(available[next].dataset.tool as Tool);
  },{passive:false});
  function reset() {
    game.dispose();game=new Game(seed);lastSolid=game.cave.solid.slice();
    priorPosition=game.player.translation();priorFoot=game.footOffset;
    game.cave.onTileBroken=shatterTile;
    for(const mesh of sections.values()){terrain.remove(mesh);mesh.geometry.dispose();}
    sections.clear();focusY=SPAWN.y+1.5;
    seenRevision=-1;lastPhase=-1;focus=SPAWN.x+1;pressed=drillMouseMoved=false;held.clear();
    for(const visual of crateMeshes.values()) removeCrateVisual(visual);
    crateMeshes.clear();
    lavaTint.visible=false;
    bursts.length=0;waterSurfaces=[];nextSplash=nextBubble=nextDrillSparks=pickFlashLife=0;
    ripples.clear();bubbles.clear();pickupEffects.clear();
    hookImpactTime=-Infinity;
    puffs.length=0;drillSpinUntil=nextDrillSmoke=nextSkidDust=0;
    lastDownTap=-Infinity;crouchBlend=hipAdjustment=0;
    walkCycle.reset();
    idleAnimation.cancel();
    tool='hands';swing=queuedAim=undefined;drillTap=handPressHandled=false;pendingEquip=null;wheelDistance=0;updateToolHud();
    messageUntil=0;status.textContent='';placeCamera();canvas.focus({preventScroll:true});
  }
  const keys=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyG',...useKeys,
    'ShiftLeft','ShiftRight','AltLeft','AltRight','KeyF','KeyX',...Object.keys(TOOL_KEYS)];
  function toolTarget({direction,keyboard}:Aim):ToolTarget|null {
    if(game.lavaBurnTicks || game.crates.carried || tool==='grapple') return null;
    if(tool!=='drill') {
      const crate=game.crates.target(game.player,direction,tool);
      if(crate) return {...crate.body.translation(),crate};
    }
    return game.digTarget(direction.x,direction.y,tool==='hands',keyboard);
  }
  function retargetSwing(aim:Aim) {
    if(swing && aim.keyboard && (!swing.aim.keyboard || !sameDirection(swing.aim.direction,aim.direction)))
      swing=undefined;
  }
  function aimsAtPickaxeCorner({direction,keyboard}:Aim) {
    if(tool!=='pickaxe') return false;
    const {x,y}=pickaxeAim(direction,keyboard);
    return x!==0 && y!==0;
  }
  function startSwing(aim:Aim) {
    if(tool==='drill' || tool==='grapple' || swing || game.rolling || game.crates.carried || game.digCooldown>0) return false;
    const t=toolTarget(aim);
    const corner=aimsAtPickaxeCorner(aim) && !t?.crate;
    let strike=aim.direction;
    let facing=Math.abs(strike.x)>.12 ? Math.sign(strike.x) : game.facing;
    if(t) {
      const p=game.player.translation();
      const headroom=aim.keyboard && !aim.direction.y && tool==='pickaxe' && !t.crate && t.y>Math.floor(p.y);
      if(headroom || (!aim.keyboard && !corner) || t.crate) {
        const offset=t.crate ? 0 : .5;
        strike={x:t.x+offset-p.x,y:t.y+offset-p.y-.035};
        if(!headroom) facing=Math.abs(strike.x)>.12 ? Math.sign(strike.x) : game.facing;
      }
    }
    // Keep the diagonal direction through windup, and find its corner from
    // the miner's current tile so a step uphill can't leave the swing level.
    const target=corner ? null : t;
    swing={target,aim,facing,
      angle:Math.atan2(strike.y,Math.abs(strike.x)),tick:0,
      strikeTick:tool==='hands' ? HANDS_STRIKE_TICK : PICKAXE_STRIKE_TICK};
    return true;
  }
  function updateSwing() {
    if(game.rolling) swing=queuedAim=undefined;
    if(!swing) return;
    swing.tick++;
    if(swing.tick===swing.strikeTick) {
      const t=tool==='hands' ? toolTarget(swing.aim) : swing.target ?? toolTarget(swing.aim);
      if(t?.crate && tool==='hands' && game.crates.grab(t.crate)) {
        swing=queuedAim=undefined;
        handPressHandled=true;
        updateToolHud();
        status.textContent=touch ? 'Tap Drop to put the crate down.' : 'Use Hands again to drop the crate.';
        messageUntil=time+2.3;
        return;
      }
      if(t?.crate && tool==='pickaxe') game.crates.strike(t.crate,game.player);
      else if(t && !t.crate) {
        const p=game.player.translation(), byHand=tool==='hands';
        const {direction,keyboard}=swing.aim;
        const tile=aimsAtPickaxeCorner(swing.aim)
          ? game.diagonalDigHits(t.x,t.y,direction,p)[0]?.tile
          : game.cave.digTiles(t.x,t.y,p.x,p.y,byHand,direction,keyboard)[0];
        if(tile!==undefined && game.dig(t.x,t.y,byHand,direction,keyboard)) {
          const x=tile%WIDTH+.5,y=Math.floor(tile/WIDTH)+.5;
          if(tool==='pickaxe') pickaxeSparks(x,y);
          burst(x,y,'earth');
        }
      }
    }
    if(swing.tick>=SWING_TICKS) swing=undefined;
  }
  function useTool() {
    if(game.lavaBurnTicks) return;
    idleAnimation.cancel();
    handPressHandled=false;
    if(tool==='drill'){drillTap=true;return;}
    if(tool==='grapple') {
      game.useGrapple(readToolAim().direction);
      lastDownTap=-Infinity;
      updateToolAction();
      return;
    }
    if(game.rolling) return;
    if(tool==='hands' && game.crates.carried) {
      dropCrate();
      handPressHandled=true;
      return;
    }
    const aim=readToolAim();
    retargetSwing(aim);
    queuedAim=startSwing(aim) ? undefined : aim;
  }
  function keyDown(code:string,at:number) {
    const usesTool=useKeys.includes(code);
    if(game.lavaBurnTicks && (usesTool || code==='KeyX')) return;
    idleAnimation.cancel();
    if(!game.lavaBurnTicks && !held.has(code) && !game.grapple.deployed) {
      if((code==='ArrowDown' || code==='KeyS') && !downHeld()) {
        const doubleTap=at-lastDownTap<=DOWN_DOUBLE_TAP_MS;
        if(doubleTap) game.requestStance('roll');
        lastDownTap=doubleTap ? -Infinity : at;
      } else if(code==='ArrowUp' || code==='KeyW') {
        game.requestStance('stand');
        lastDownTap=-Infinity;
      }
    }
    if(code==='Space' && !held.has(code)) game.jump();
    if(usesTool && !held.has(code)) useTool();
    if(code==='KeyX' && !held.has(code)) {
      selectTool('drill');
      if(tool==='drill') drillTap=true;
    }
    held.add(code);
  }
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyR' && e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      if(!e.repeat) reset();
      return;
    }
    if(!keys.includes(e.code) || (e.target instanceof HTMLButtonElement && e.code==='Space')) return;
    if(aimMode==='mouse' && (e.code==='AltLeft' || e.code==='AltRight')) return;
    e.preventDefault();
    if(e.code==='KeyG'){if(!e.repeat) aimTilesButton.click();return;}
    if(TOOL_KEYS[e.code]){if(!e.repeat) selectTool(TOOL_KEYS[e.code]);return;}
    if(e.repeat) return;
    keyDown(e.code,e.timeStamp);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  function clearInput() {
    held.clear();pressed=drillTap=drillMouseMoved=false;queuedAim=undefined;
    lastDownTap=-Infinity;last=0;acc=0;idleAnimation.cancel();
    priorPosition=game.player.translation();priorFoot=game.footOffset;
  }
  window.addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',clearInput);
  function point(e:PointerEvent) {
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2;
    const moved=!pointerKnown || x!==pointer.x || y!==pointer.y;
    drillMouseMoved ||= moved;
    if(moved && aimMode==='mouse') idleAnimation.cancel();
    pointer.set(x,y);
    pointerKnown=true;
  }
  canvas.addEventListener('pointermove',point);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 || game.lavaBurnTicks) return;
    point(e);pressed=true;canvas.setPointerCapture(e.pointerId);canvas.focus();useTool();
  });
  canvas.addEventListener('lostpointercapture',()=>{pressed=false});
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-key]')){
    const code=button.dataset.key!;
    button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keyDown(code,e.timeStamp)};
    button.onlostpointercapture=()=>held.delete(code);
  }
  document.querySelector<HTMLButtonElement>('#restart')!.onclick=reset;
  document.querySelector<HTMLButtonElement>('#new-cave')!.onclick=()=>{
    seed=crypto.getRandomValues(new Uint32Array(1))[0];reset();
  };
  status.textContent='';

  function updateHud() {
    const phase=game.completed ? 3 : game.cave.cooled ? 2 : game.cave.mined ? 1 : 0;
    if(phase===lastPhase) return;
    lastPhase=phase;
    label.textContent=phase===3?'OBJECTIVE COMPLETE':'OBJECTIVE';
    objective.textContent=['Explore the cave and cut a tunnel','Keep digging or release the reservoir','Jump onto the new obsidian','Explore beyond the obsidian'][phase];
    document.querySelectorAll('.progress b').forEach((el,i)=>el.classList.toggle('on',i<=phase));
  }
  function frame(now:number) {
    const elapsed=last ? now-last : 0;
    if(resolution.sample(document.hidden ? 0 : elapsed)) resize();
    const dt=Math.min(elapsed/1000,.1);last=now;acc+=dt;time+=dt;
    const respawns=game.respawns, ownedBefore=game.owned.size,drillWasCooling=game.drillCoolingDown;
    while(acc>=STEP) {
      const alive=!game.lavaBurnTicks;
      const axis=alive ? horizontalMovement() : 0,vertical=alive ? verticalMovement() : 0;
      const aim=readToolAim(game.player.translation(),axis,vertical);
      const facing=Math.abs(aim.direction.x)>.06 ? Math.sign(aim.direction.x) : game.facing;
      const usingTool=alive && itemUseHeld();
      if(alive && !handPressHandled && (tool==='hands' || tool==='pickaxe') && !game.crates.carried) {
        const swingAim=usingTool ? aim : queuedAim;
        if(swingAim) {
          if(usingTool) retargetSwing(swingAim);
          if(startSwing(swingAim)) queuedAim=undefined;
        }
      }
      updateSwing();
      const drill=tool==='drill' && (usingTool || drillTap || held.has('KeyX'));
      const newDrillPress=drillTap;
      drillTap=false;
      priorPosition=game.player.translation();priorFoot=game.footOffset;
      const before=alive && waterSurfaces.length && time>=nextSplash ? priorPosition : undefined;
      const beforeFoot=priorFoot;
      const drillRetarget=drill && !!game.drillDirection && (newDrillPress ||
        aim.keyboard && !!(axis || vertical) && !sameDirection(game.drillDirection,aim.direction));
      // Re-aim on pointer movement, then keep the line when the cursor stops.
      const drillDirection=(drill && (!game.drillDirection || drillRetarget || !aim.keyboard && drillMouseMoved) ||
        tool==='drill' && !drill && game.drillHeat>0) ? aim.direction : undefined;
      drillMouseMoved=false;
      const respawnCount=game.respawns;
      const onRope=game.grapple.deployed;
      game.step(axis,{
        facing,
        roll:vertical<=0 && (held.has('ShiftLeft')||held.has('ShiftRight')),
        jet:held.has('KeyF'),drill,drillAim:drillDirection,drillRetarget,
        swim:held.has('Space') || !onRope && (held.has('KeyW') || held.has('ArrowUp')),
        vertical:onRope ? 0 : vertical,grappleReel:onRope ? vertical : 0
      });
      if(game.grappleImpact) {
        const {point,direction}=game.grappleImpact;
        hookImpactTime=time;
        hookFlash.position.set(point.x,point.y,1.43);
        drillSparks(point.x,point.y,direction.x,direction.y);
      }
      if(game.drillCoolingDown) drillSpinUntil=0;
      else if(game.drillDirection) drillSpinUntil=time+.17;
      if(game.drillImpact && game.drillDirection && time>=nextDrillSparks) {
        drillSparks(game.drillImpact.x,game.drillImpact.y,game.drillDirection.x,game.drillDirection.y);
        nextDrillSparks=time+.035;
      }
      if(alive && game.lavaBurnTicks) {
        swing=queuedAim=undefined;
        drillSpinUntil=0;
        lastDownTap=-Infinity;
        clearToolInput();
        pickupEffects.clear();
      }
      if(respawnCount!==game.respawns) {
        priorPosition=game.player.translation();priorFoot=game.footOffset;
        swing=queuedAim=undefined;drillSpinUntil=0;lastDownTap=-Infinity;crouchBlend=hipAdjustment=0;
        walkCycle.reset();
      }
      if(before && !game.lavaBurnTicks && respawnCount===game.respawns) {
        const after=game.player.translation();
        const vx=(after.x-before.x)/STEP,vy=(after.y-before.y)/STEP;
        if(Math.hypot(vx,vy)>.35) {
          // Sample the base of the current form at both ends of the step.
          const crossing=waterCrossing(waterSurfaces,{x:before.x,y:before.y-beforeFoot},
            {x:after.x,y:after.y-game.footOffset});
          if(crossing) {
            splash(crossing.x,crossing.y,crossing.cap,crossing.entering,vx,vy);
            nextSplash=time+.075;
          }
        }
      }
      acc-=STEP;flowFrame++;
    }
    if(game.owned.size>ownedBefore) {
      const acquired=Array.from(game.owned).slice(ownedBefore);
      const kind=acquired[acquired.length-1];
      for(const upgrade of acquired) pickupEffects.play(upgrade,time,game.facing);
      const equipment=acquired.filter((upgrade):upgrade is Equipment=>
        upgrade==='pickaxe' || upgrade==='drill' || upgrade==='grapple').at(-1);
      if(equipment) pendingEquip=game.lavaBurnTicks || !selectTool(equipment) ? equipment : null;
      updateToolHud();
      if(!equipment) status.textContent=upgrades[kind].name+' acquired. '+pickupHint(kind);
      else if(!pendingEquip) status.textContent=upgrades[equipment].name+' equipped. '+pickupHint(equipment);
      else status.textContent=upgrades[equipment].name+' acquired.'+(game.crates.carried ? ' Put down the crate to equip it.' : '');
      messageUntil=time+4;
    }
    if(pendingEquip && !game.crates.carried && !game.lavaBurnTicks) {
      const equipment=pendingEquip;
      if(selectTool(equipment)) {
        pendingEquip=null;
        status.textContent=upgrades[equipment].name+' equipped. '+pickupHint(equipment);
        messageUntil=time+4;
      }
    }
    if(drillWasCooling!==game.drillCoolingDown) {
      updateToolHud();
      if(!game.lavaBurnTicks && respawns===game.respawns) {
        status.textContent=game.drillCoolingDown ? 'Drill overheated. Cooling down…' : 'Drill ready.';
        messageUntil=time+(game.drillCoolingDown ? DRILL_COOLDOWN_SECONDS : 1.4);
      }
    }
    if(respawns!==game.respawns){
      pickupEffects.clear();
      updateToolHud();
      status.textContent=game.respawnReason==='oxygen' ? 'Out of oxygen. Back on the bank.' : 'Back on the bank';
      messageUntil=time+1.4;
    }
    updateDrillHeatHud();
    if(tool==='grapple') updateToolAction();
    if(messageUntil && time>messageUntil){status.textContent='';messageUntil=0;}
    const p=game.player.translation(),v=game.player.linvel();
    // Interpolate the visible avatar between fixed physics ticks. Foot and
    // body height are sampled separately because changing stance moves the capsule center.
    const alpha=T.MathUtils.clamp(acc/STEP,0,1);
    const renderX=T.MathUtils.lerp(priorPosition.x,p.x,alpha);
    const renderY=T.MathUtils.lerp(priorPosition.y,p.y,alpha);
    const baseY=T.MathUtils.lerp(priorPosition.y-priorFoot,p.y-game.footOffset,alpha);
    pickupEffects.update(time,p.x,p.y+(game.rolling ? .30 : 0));
    let closestDistance=Infinity, next='';
    for(let i=0;i<game.pickups.length;i++) {
      const pickup=game.pickups[i], owned=game.owned.has(pickup.kind), marker=markers[i];
      marker.visible=!owned;
      marker.position.set(pickup.x,pickup.y+.09*Math.sin(time*2.7+i),1);
      marker.rotation.y=.23*Math.sin(time*2+i);
      const slot=slots.get(pickup.kind)!;
      if(slot.classList.contains('owned')!==owned) {
        slot.classList.toggle('owned',owned);
        slot.querySelector('small')!.hidden=!owned;
      }
      const dx=pickup.x-p.x, dy=pickup.y-p.y, distance=Math.hypot(dx,dy);
      if(!owned && distance<closestDistance) {
        closestDistance=distance;
        const arrows=['→','↗','↑','↖','←','↙','↓','↘'];
        const arrow=arrows[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
        next=arrow+' '+upgrades[pickup.kind].name+' · '+Math.ceil(distance)+' m';
      }
    }
    if(nearest.textContent!==next) {nearest.textContent=next;nearest.hidden=!next;}
    if(lastPhase===-1 || game.owned.size!==ownedBefore) {
      for(const button of touchGear) button.hidden=!game.owned.has(button.dataset.gear as Upgrade);
      fuel.hidden=!game.owned.has('jet');
    }
    if(!fuel.hidden && tank.value!==game.fuel) tank.value=game.fuel;
    const showOxygen=game.inWater || game.oxygen<OXYGEN_SECONDS;
    if(oxygen.hidden===showOxygen) oxygen.hidden=!showOxygen;
    const airLevel=game.oxygen/OXYGEN_SECONDS;
    if(showOxygen && air.value!==airLevel) {
      air.value=airLevel;
      oxygen.toggleAttribute('data-low',airLevel<=.25);
    }
    const jumpLabel=game.inWater ? 'Swim up' : 'Jump';
    if(touchJump.textContent!==jumpLabel) touchJump.textContent=jumpLabel;
    const changed=seenRevision!==game.cave.revision;
    if(changed){
      for(const [id,chunk] of game.cave.chunks) {
        let mesh=sections.get(id);
        if(mesh && mesh.userData.version===chunk.version) continue;
        const geometry=geology(chunk);
        if(mesh){mesh.geometry.dispose();mesh.geometry=geometry;}
        else {mesh=new T.Mesh(geometry,rockSurface);sections.set(id,mesh);terrain.add(mesh);}
        mesh.userData.version=chunk.version;
      }
      for(let i=0;i<WIDTH*HEIGHT;i++) if(game.cave.solid[i]===Material.Obsidian && !lastSolid[i])
        burst(i%WIDTH+.5,Math.floor(i/WIDTH)+1,'steam');
      lastSolid.set(game.cave.solid);seenRevision=game.cave.revision;
    }
    const showLavaTint=game.lavaBurnTicks>0 || game.crates.hasBurningCrate;
    const newLavaTint=showLavaTint && !lavaTint.visible;
    lavaTint.visible=showLavaTint;
    if(flowFrame>=3||changed||newLavaTint){
      if(changed || waterRevision!==game.cave.waterRevision) {
        const patches=fluidPatches(game.cave.water,game.cave.solid,WIDTH,HEIGHT,0);
        waterSurfaces=patches.flatMap(patch=>patch.surface ? [patch.surface] : []);
        water.geometry.dispose();water.geometry=liquidGeometry(patches);
        waterTint.geometry.dispose();waterTint.geometry=liquidGeometry(patches,false,true);
        waterRevision=game.cave.waterRevision;
      }
      if(changed || lavaInView || lavaRevision!==game.cave.lavaRevision || newLavaTint) {
        const patches=fluidPatches(game.cave.lava,game.cave.solid,WIDTH,HEIGHT,time,true);
        lava.geometry.dispose();
        lava.geometry=liquidGeometry(patches,true);
        if(showLavaTint) {
          lavaTint.geometry.dispose();
          lavaTint.geometry=liquidGeometry(patches,true,true);
        }
        lavaRevision=game.cave.lavaRevision;
      }
      flowFrame=0;
    }
    for(const p of game.crates.broken) burst(p.x,p.y,'wood');
    game.crates.broken.length=0;
    for(const [crate,visual] of crateMeshes){
      if(game.crates.active.has(crate.collider.handle)) continue;
      removeCrateVisual(visual);crateMeshes.delete(crate);
    }
    const carryPosition=game.crates.carried ? game.crates.carryPosition(game.player,game.facing) : null;
    if(carryPosition) {
      carryPosition.x+=renderX-p.x;
      carryPosition.y+=renderY-p.y;
    }
    carryGrips.visible=!!carryPosition;
    for(const crate of game.crates.active.values()){
      let visual=crateMeshes.get(crate);
      if(!visual) {
        visual={mesh:new T.Mesh(woodenCrate,facetMaterial)};
        scene.add(visual.mesh);crateMeshes.set(crate,visual);
      }
      const {mesh}=visual;
      const carried=game.crates.carried===crate;
      const position=carried && carryPosition ? carryPosition : crate.body.translation();
      mesh.position.set(position.x,position.y,carried ? 1.20 : .99);
      mesh.rotation.z=carried ? 0 : crate.body.rotation();
      if(crate.burnRemaining>0) {
        if(!visual.fire) {
          visual.fire=lavaBurnEffect(texture);
          visual.fire.group.scale.setScalar(.68);
          scene.add(visual.fire.group);
          mesh.material=facetMaterial.clone();
        }
        const progress=T.MathUtils.clamp(1-(crate.burnRemaining-acc)/CRATE_LAVA_BURN_SECONDS,0,1);
        mesh.material.color.lerpColors(unburnedWood,charredWood,T.MathUtils.smoothstep(progress,.12,.65));
        mesh.scale.setScalar(1-.90*T.MathUtils.smoothstep(progress,.55,1));
        visual.fire.update(progress,position.x,position.y+.09);
      }
      if(carried) {
        carryGrips.setMatrixAt(0,transform.makeTranslation(position.x-.245,position.y-.26,1.48));
        carryGrips.setMatrixAt(1,transform.makeTranslation(position.x+.245,position.y-.26,1.48));
        carryGrips.instanceMatrix.needsUpdate=true;
      }
    }
    pickFlashLife=Math.max(0,pickFlashLife-dt);
    pickFlash.visible=pickFlashLife>0;
    if(pickFlash.visible) {
      const strength=pickFlashLife/.12;
      pickFlash.material.opacity=.95*strength;
      pickFlash.scale.set(1.35-.46*strength,1.35-.46*strength,1);
    }
    fragments.count=0;
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];b.life-=dt;
      if(b.life<=0){bursts.splice(i,1);continue;}
      b.vy-=dt*b.gravity;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=dt*(b.spin ?? 3);
      const size=(b.size ?? 1)*Math.min(1,b.life*5);
      transform.makeRotationZ(b.angle).scale(scale.set(size,size*b.stretch,size)).setPosition(b.x,b.y,b.z);
      fragments.setColorAt(fragments.count,b.color);
      fragments.setMatrixAt(fragments.count++,transform);
    }
    fragments.visible=fragments.count>0;
    if(fragments.visible) {
      fragments.instanceMatrix.needsUpdate=true;
      fragments.instanceColor!.needsUpdate=true;
    }
    motes.count=0;
    let poolLevel=0;
    for(let x=22;x<30;x++) poolLevel+=game.cave.lava[x+(SHELF-1)*WIDTH];
    for(let i=0;i<moteCount;i++){
      const u=(noise(i,8)+time*(.17+.12*noise(i,3)))%1;
      const x=22+noise(i,9)*8;
      const depth=game.cave.lava[Math.floor(x)+(SHELF-1)*WIDTH];
      if(depth<.05) continue;
      const size=Math.sin(Math.PI*u)*Math.sqrt(depth);
      transform.makeScale(size,size,size).setPosition(x+.13*Math.sin(time+i),SHELF+u*1.35,.8);
      motes.setMatrixAt(motes.count++,transform);
    }
    motes.instanceMatrix.needsUpdate=true;
    poolGlow.material.opacity=.38*poolLevel/8;
    const follow=Math.max(Math.min(halfWidth-1,WIDTH/2),Math.min(Math.max(WIDTH-halfWidth+1,WIDTH/2),renderX+1));
    const ease=1-Math.exp(-dt*5);
    focus+=(follow-focus)*ease;
    focusY+=(renderY+1.5-focusY)*ease;
    placeCamera();

    const axis=horizontalMovement(),vertical=verticalMovement();
    const lockedDrill=tool==='drill' ? game.drillDirection : null;
    const inputAim=readToolAim(p,axis,vertical);
    const ropePoints=game.grapple.points,ropeEnd=ropePoints.at(-1);
    const direction=lockedDrill ?? (ropeEnd ? {x:ropeEnd.x-p.x,y:ropeEnd.y-p.y} : inputAim.direction);
    const isAiming=(inputAim.keyboard ? vertical!==0 : pointerKnown) || tool==='drill' || tool==='grapple';
    const carrying=!!game.crates.carried;
    const burning=game.lavaBurnTicks>0;
    const drillRunning=tool==='drill' && time<drillSpinUntil;
    const overheat=game.drillCoolingDown ? game.drillHeat : 0;
    const toolHeld=itemUseHeld() || held.has('KeyX');
    const idle=idleAnimation.update(dt,game.grounded && !axis && !vertical && Math.abs(v.x)<.15 && Math.abs(v.y)<.8 &&
      !game.crouching && !game.rolling && !game.slideSpeed && !game.spinning && !game.inWater && !game.jetting &&
      !carrying && !burning && !game.grapple.deployed && !drillRunning && !(tool==='drill' && overheat>0) &&
      !swing && !queuedAim && !toolHeld && !held.has('Space'));
    const idleWeight=idle?.weight ?? 0;
    const burn=burning ? 1-(game.lavaBurnTicks-acc/STEP)/LAVA_BURN_TICKS : null;
    const soot=burn===null ? 0 : T.MathUtils.smoothstep(burn,.15,.65);
    const facing=carrying || burning ? game.facing : swing?.facing ?? (isAiming && Math.abs(direction.x)>.06 ? Math.sign(direction.x) : game.facing);
    const pitch=carrying || burning ? 0 : swing?.angle ?? (isAiming ? Math.atan2(direction.y,Math.abs(direction.x)) : 0);
    const poseEase=1-Math.exp(-dt*19);
    const posePitch=game.spinning ? 0 : pitch*(1-idleWeight);
    crouchBlend=T.MathUtils.lerp(crouchBlend,game.crouching ? 1 : 0,poseEase);
    const aimDip=Math.max(0,-posePitch)/(Math.PI/2);
    const stretch=Math.max(0,posePitch)/(Math.PI/2);
    const slideDirection=Math.sign(game.slideSpeed);
    const slideBlend=T.MathUtils.smoothstep(Math.abs(game.slideSpeed),0,3.8);
    if(!slideDirection) nextSkidDust=0;
    const hipX=-.19*crouchBlend-.07*slideDirection*facing*slideBlend;
    let hipY=-.31-.355*crouchBlend-.05*aimDip*(1-crouchBlend)-(idle?.dip ?? 0)*idleWeight;
    const walking=game.grounded && !game.rolling && !burning && !game.drilling && !game.jetting && !game.spinning;
    let targetHipAdjustment=0;
    let feet:{x:number;y:number;angle:number}[]|undefined;
    if(walking) {
      walkCycle.update(renderX,slideDirection ? 0 : v.x,dt,crouchBlend,game.groundSlope,WALK_ARM_RATE[tool]);
      feet=[0,1].map(i=>{
        const index=facing>0 ? i : 1-i;
        const step=walkCycle.foot(index);
        const leading=index===(slideDirection>0 ? 1 : 0);
        const braced=(index ? .14 : -.14)+slideDirection*(leading ? .17 : -.06);
        const offset=T.MathUtils.lerp(step.x,braced,slideBlend),x=renderX+offset;
        const floor=game.footGround(x,baseY);
        if(floor && leading && Math.abs(game.slideSpeed)>.85 && time>=nextSkidDust && !game.cave.isWaterAt(x,floor.y+.09)) {
          skidDust(x,floor.y,floor.angle,game.slideSpeed);
          nextSkidDust=time+.045;
        }
        // The boots are in front of the cave face and project slightly lower.
        const sole=floor ? floor.y-baseY+.06 : .05;
        const toeLift=i===1 ? (idle?.toeLift ?? 0)*idleWeight : 0;
        return {x:offset*facing,y:-.80+sole+step.lift*(1-slideBlend)+toeLift,
          angle:((floor?.angle ?? 0)+step.pitch*(1-slideBlend))*facing};
      });
      const [left,right]=feet;
      const reach=Math.min(avatar.legHipLimit(0,hipX,left.x,left.y,left.angle),
        avatar.legHipLimit(1,hipX,right.x,right.y,right.angle));
      const strideDip=.065*T.MathUtils.smoothstep(Math.abs(v.x),0,4)*(1-crouchBlend);
      targetHipAdjustment=Math.max(left.y+.13,right.y+.13,hipY-.25,Math.min(hipY-strideDip,reach))-hipY;
    } else walkCycle.reset();
    hipAdjustment=T.MathUtils.lerp(hipAdjustment,targetHipAdjustment,1-Math.exp(-dt*11));
    hipY+=hipAdjustment+walkCycle.torsoBob*(1-slideBlend);
    const strideRock=.075*walkCycle.strideSwing*(1-slideBlend)*(1-.5*crouchBlend);
    avatar.group.position.set(renderX,baseY+.80-soot*.11,1);
    avatar.group.visible=!game.rolling;
    avatar.group.scale.set(facing,1-soot*.15,1);
    avatar.group.rotation.z=burn!==null ? facing*(Math.sin(burn*29)*.16*(1-soot)-soot*.35) :
      game.spinning ? avatar.group.rotation.z-game.facing*dt*14 : 0;
    avatar.setBurn(soot,burn===null ? 0 : 1-T.MathUtils.smoothstep(burn,.15,.70));
    lavaBurn.update(burn,renderX,renderY);
    const lean=T.MathUtils.lerp(avatar.torso.rotation.z,
      posePitch*.21*(1-.5*crouchBlend)-.54*crouchBlend+.23*slideDirection*facing*slideBlend+
      strideRock+(idle?.lean ?? 0)*idleWeight,poseEase);
    avatar.torso.rotation.z=lean;
    avatar.torso.position.set(hipX-Math.sin(lean)*.08,hipY+Math.cos(lean)*.08+.025*stretch,0);
    avatar.head.rotation.z=T.MathUtils.lerp(avatar.head.rotation.z,posePitch*.28+.18*crouchBlend+(idle?.head ?? 0)*idleWeight,poseEase);
    rollBall.visible=game.rolling;
    rollBall.position.set(renderX,renderY,1);
    rollBall.rotation.z-=v.x*dt/.43;
    pack.visible=!burning && game.owned.has('jet') && !game.rolling && !game.spinning;
    exhaust.visible=game.jetting;
    exhaust.scale.y=1+.22*Math.sin(time*42);
    bit.visible=!idle && !burning && tool==='drill' && !game.rolling && (!game.spinning || drillRunning || overheat>0);
    if(bit.visible) {
      if(drillRunning) bit.rotation.x+=dt*28;
      bit.position.set(.25+Math.sin(time*93)*.07*overheat,Math.sin(time*71)*.12*overheat,0);
      bit.rotation.y=Math.sin(time*99)*.20*overheat;
      bit.rotation.z=Math.sin(time*77)*.28*overheat;
      bit.scale.setScalar(drillRunning ? .9 : .70);
      heatedDrill.setHeat(game.drillHeat,overheat);
    }
    avatar.setGravityBoots(game.owned.has('gravityBoots'));
    for(let i=0;i<2;i++) {
      const side=i ? 1 : -1;
      if(feet) {
        const {x,y,angle}=feet[i];
        avatar.poseLeg(i,hipX,hipY,x,y,angle,true);
      } else if(game.swimming && !game.grounded) {
        const kick=Math.sin(time*19+i*Math.PI);
        avatar.poseLeg(i,hipX,hipY,side*.14+.048+kick*.15,-.79+Math.max(0,kick)*.10,kick*.46);
      } else {
        avatar.poseLeg(i,hipX,hipY,side*.195+.048,-.745,side*.16);
      }
    }
    avatar.legs.instanceMatrix.needsUpdate=true;
    avatar.pickaxe.visible=!idle && !burning && tool==='pickaxe';
    const restingArm=isAiming ? Math.atan2(direction.y,Math.abs(direction.x)) : tool==='hands' ? -1.32 : -.64;
    const swingArms=walking && !idle && !carrying && !toolHeld && !swing && !queuedAim &&
      !drillRunning && !(tool==='drill' && overheat>0) && !game.grapple.deployed;
    const armWalkBlend=swingArms ? T.MathUtils.smoothstep(Math.abs(v.x),.2,2.4)*(1-slideBlend) : 0;
    const armSwing=walkCycle.armSwing;
    const swingRange=WALK_ARM_SWING[tool];
    const armCenter=tool==='hands' ? -swingRange : -Math.PI/2;
    const crouchArm=tool==='hands' ? -1.075+.425*armSwing : -.115+.225*swingRange*armSwing;
    const crouchBack=-1.25-(tool==='hands' ? .35 : .50*swingRange)*armSwing;
    const walkArm=T.MathUtils.lerp(armCenter+swingRange*armSwing,crouchArm,crouchBlend);
    const walkBack=T.MathUtils.lerp(armCenter-swingRange*armSwing,crouchBack,crouchBlend);
    const backSwing=armWalkBlend>.01 ? T.MathUtils.lerp(-1.63,walkBack,armWalkBlend)-lean : undefined;
    let armAngle=T.MathUtils.lerp(restingArm,walkArm,armWalkBlend);
    let reach=0,closed=0;
    let pickaxeSize=1,trailLead=0,trailTail=0,trailOpacity=0;
    if(carryPosition) {
      avatar.arm.getWorldPosition(shoulder);
      armAngle=Math.atan2(carryPosition.y-shoulder.y,Math.max(.18,Math.abs(carryPosition.x-shoulder.x)));
    }
    if(burn!==null) {
      armAngle=.62+Math.sin(burn*28)*.88*(1-soot)-soot*1.6;
    } else if(swing) {
      const tick=swing.tick+acc/STEP;
      const {angle:strike,strikeTick}=swing;
      if(tool==='hands') {
        reach=T.MathUtils.smoothstep(tick,0,strikeTick)*(1-T.MathUtils.smoothstep(tick,strikeTick+2,SWING_TICKS));
        closed=T.MathUtils.smoothstep(tick,strikeTick-2,strikeTick+1);
        armAngle=T.MathUtils.lerp(restingArm,strike,reach);
      } else {
        armAngle=pickaxeArmAngle(tick,strike,restingArm);
        const weight=T.MathUtils.smoothstep(tick,5,8)*(1-T.MathUtils.smoothstep(tick,9,SWING_TICKS));
        pickaxeSize=1+.14*weight;
        if(tick>PICKAXE_WINDUP_END) {
          // Sample the same arc the tool traveled, including on slower frames.
          const leadTick=Math.min(tick,PICKAXE_FOLLOW_THROUGH_END);
          const tailTick=Math.max(PICKAXE_WINDUP_END,tick-3);
          trailLead=pickaxeArmAngle(leadTick,strike,restingArm)-armAngle;
          trailTail=pickaxeArmAngle(tailTick,strike,restingArm)-armAngle;
          trailOpacity=.78*T.MathUtils.smoothstep(tick,4.2,6)*(1-T.MathUtils.smoothstep(tick,8,11.5));
        }
      }
    }
    // Cancel the torso's lean at the arm so the tool stays on its aim line.
    avatar.arm.rotation.z=armAngle-avatar.torso.rotation.z;
    // Keep the tool angled forward at the wrist so its tip clears the ground.
    const carriedToolAngle=T.MathUtils.lerp(-.42+.32*swingRange*armSwing,-.06+.16*swingRange*armSwing,crouchBlend);
    avatar.grip.rotation.z=tool==='hands' ? 0 : armWalkBlend*(carriedToolAngle-armAngle);
    avatar.posePickaxe(pickaxeSize,trailLead,trailTail,trailOpacity);
    avatar.poseHands(tool==='hands' && !!swing,reach,closed,avatar.arm.rotation.z,backSwing);
    avatar.poseIdle(idle);
    speechBubble.show(idle?.speech,idleWeight);
    if(idle?.speech && speechBubble.sprite.visible) {
      avatar.head.getWorldPosition(speechBubble.sprite.position);
      speechBubble.sprite.position.x+=facing*.42;
      speechBubble.sprite.position.y+=.86+Math.sin(idle.time*4)*.045;
      speechBubble.sprite.position.z=1.8;
    }
    launcher.visible=!idle && tool==='grapple' && !burning && !game.rolling;
    rope.visible=hook.visible=launcher.visible && ropePoints.length>0;
    if(rope.visible) {
      launcher.localToWorld(ropeGrip.set(.4,0,0));
      rope.count=ropePoints.length;
      ropePoints.forEach((start,i)=>{
        const end=ropePoints[i+1] ?? ropeGrip;
        const dx=end.x-start.x,dy=end.y-start.y;
        transform.makeRotationZ(Math.atan2(dy,dx)-Math.PI/2).scale(ropeScale.set(1,Math.hypot(dx,dy),1));
        transform.setPosition((start.x+end.x)/2,(start.y+end.y)/2,1.30);
        rope.setMatrixAt(i,transform);
      });
      rope.instanceMatrix.needsUpdate=true;
      const tip=ropePoints[0],hookAim=game.grapple.direction!;
      hook.position.set(tip.x,tip.y,1.30);
      hook.rotation.z=Math.atan2(hookAim.y,hookAim.x)+(game.grapple.attached ? Math.PI : 0);
    }
    const flashAge=(time-hookImpactTime)/.23;
    hookFlash.visible=flashAge<1;
    if(hookFlash.visible) {
      const spread=.48+.85*flashAge;
      hookFlash.scale.set(spread,spread,1);
      hookFlash.material.opacity=(1-flashAge)*.84;
    }
    const overheated=overheat>0, justOverheated=overheated && !drillWasCooling;
    if(bit.visible && (drillRunning || overheated) && (time>=nextDrillSmoke || justOverheated)) {
      bit.localToWorld(overheated ? smokeOrigin.set(-.14,0,0) : smokeOrigin.set(.02,.22,.21));
      if(overheated) smokeOrigin.y+=.32;
      const count=justOverheated ? 14 : overheated ? Math.ceil(overheat*6) : 1;
      const spread=overheated ? .42 : 0;
      for(let i=0;i<count && puffs.length<smoke.instanceMatrix.count;i++) {
        puffs.push({x:smokeOrigin.x+(Math.random()-.5)*spread,y:smokeOrigin.y+(Math.random()-.5)*spread,
          z:smokeOrigin.z+.16,vx:-direction.x*.65+(Math.random()-.5)*(overheated ? 2 : .4),
          vy:1.35+Math.random()*(overheated ? 1.9 : .55),age:0,
          life:overheated ? .95+Math.random()*.45 : .46+Math.random()*.15,
          size:overheated ? 1.65+overheat*.75+Math.random()*.5 : 1,color:overheated ? overheatedSmokeColor : normalSmokeColor});
      }
      nextDrillSmoke=time+(overheated ? .13-overheat*.07 : .06);
    }
    updatePuffs(dt);
    if(!burning && time>=nextBubble) {
      if(game.rolling) mouth.set(p.x,p.y+.14,1.10);
      else avatar.head.localToWorld(mouth.set(.19,.035,.16));
      const y=mouth.y-(mouth.z-LIQUID_FRONT)*CAMERA_LIFT/CAMERA_DISTANCE;
      if(game.cave.isWaterAt(mouth.x,y+.07)) {
        bubbles.emit(mouth.x,y);
        nextBubble=time+.58+Math.random()*.61;
      }
    }
    bubbles.update(dt,game.cave,waterSurfaces);
    lamp.visible=!burning && !game.rolling && !game.spinning;
    const liveAim={direction,keyboard:inputAim.keyboard};
    const pending=swing && (!showAimTiles || swing.tick<swing.strikeTick) &&
      !(liveAim.keyboard && aimsAtPickaxeCorner(liveAim) &&
        (!swing.aim.keyboard || !sameDirection(liveAim.direction,swing.aim.direction))) ? swing : undefined;
    const previewAim=pending?.aim ?? liveAim;
    const drillLockedOut=tool==='drill' && game.drillCoolingDown;
    const t=drillLockedOut || (showAimTiles && tool==='drill') ? null :
      (tool==='hands' ? null : pending?.target) ?? toolTarget(previewAim);
    const activeCrate=t?.crate && game.crates.active.has(t.crate.collider.handle);
    const diagonalHits=t && !t.crate && aimsAtPickaxeCorner(previewAim)
      ? game.diagonalDigHits(t.x,t.y,previewAim.direction,p) : undefined;
    const targetTiles=diagonalHits?.map(hit=>hit.tile) ?? (t && !t.crate
      ? game.cave.digTiles(t.x,t.y,p.x,p.y,tool==='hands',previewAim.direction,previewAim.keyboard) : []);
    const primaryTile=targetTiles[0];
    reticle.visible=t!==null && (t.crate ? !!activeCrate :
      !showAimTiles && primaryTile!==undefined);
    reticle.scale.setScalar(t?.crate ? .86 : 1);
    if(t && activeCrate) {
      const box=t.crate!.body.translation();
      reticle.position.set(box.x,box.y,1.30);
    } else if(primaryTile!==undefined) reticle.position.set(primaryTile%WIDTH+.5,Math.floor(primaryTile/WIDTH)+.5,.71);
    tileGizmos.visible=false;
    for(const outline of bevelGizmos) outline.visible=false;
    if(showAimTiles && !carrying && !burning && !drillLockedOut) {
      let tiles=tool==='drill' ? game.cave.drillTiles(p.x,p.y,direction.x,direction.y) :
        game.rolling ? [] : targetTiles;
      if(diagonalHits && !game.rolling) {
        tiles=[];
        let bevelCount=0;
        for(const {tile,bevel} of diagonalHits) {
          if(!bevel) {
            tiles.push(tile);
            continue;
          }
          const outline=bevelGizmos[bevelCount++];
          outline.position.set(bevel.x+.5,bevel.y+.5,.71);
          outline.scale.set(bevel.side,bevel.vertical,1);
          outline.visible=true;
        }
      }
      const corner=t && !t.crate && aimsAtPickaxeCorner(previewAim) ? t.x+t.y*WIDTH : undefined;
      const showCornerGuide=corner!==undefined && tiles.length>0 && !tiles.includes(corner);
      if(showCornerGuide) tiles=[corner,...tiles];
      tileGizmos.count=tiles.length;
      tileGizmos.visible=tiles.length>0;
      if(tileGizmos.visible) {
        tileGizmos.setColorAt(0,showCornerGuide ? cornerGuideColor : targetColor);
        tileGizmos.instanceColor!.needsUpdate=true;
        tiles.forEach((i,slot)=>{
          const scale=showCornerGuide && slot===0 ? .72 : 1;
          transform.makeScale(scale,scale,1).setPosition(i%WIDTH+.5,Math.floor(i/WIDTH)+.5,.71);
          tileGizmos.setMatrixAt(slot,transform);
        });
        tileGizmos.instanceMatrix.needsUpdate=true;
      }
    }
    canvas.style.cursor=aimMode==='mouse'&&(reticle.visible||tileGizmos.visible)?'crosshair':'default';
    updateHud();
    ripples.update(time);
    lavaInView=false;
    renderer.render(scene,camera);
    if(!loading.hidden) finishLoading();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(err=>{
  console.error(err);
  finishLoading();
  status.textContent='The cave could not start. Enable WebGL 2 or hardware acceleration, then reload.';
});
