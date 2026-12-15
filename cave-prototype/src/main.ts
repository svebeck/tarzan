import './style.css';
import * as T from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game, OXYGEN_SECONDS, STEP } from './game.ts';
import { Material, WIDTH, HEIGHT, SHELF, SPAWN } from './cave.ts';
import { cavern, facetMaterial, geology, glow, glowTexture, liquidGeometry, miner, noise, terrainMaterial } from './art.ts';
import { fluidPatches, waterCrossing, type FluidSurface } from './fluid-surface.ts';
import { WaterRipples } from './water-ripples.ts';
import { RenderScale } from './render-scale.ts';
import { gearModel, pickupMarker } from './gear-art.ts';
import { upgrades, type Tool, type Upgrade } from './upgrades.ts';

const canvas=document.querySelector<HTMLCanvasElement>('#cave')!;
const status=document.querySelector<HTMLElement>('#status')!;
const label=document.querySelector<HTMLElement>('#objective-label')!;
const objective=document.querySelector<HTMLElement>('#objective')!;
const STRIKE_TICK=5;
const SWING_TICKS=14;
const TOOL_KEYS:Record<string,Tool>={Digit1:'hands',Digit2:'pickaxe',Digit3:'drill'};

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
  const terrain=new T.Group(), rockSurface=terrainMaterial();
  const sections=new Map<number,T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>>();
  const ripples=new WaterRipples();
  const water=new T.Mesh(new T.BufferGeometry(),ripples.material);
  const lava=new T.Mesh(new T.BufferGeometry(),facetMaterial);
  let waterSurfaces:FluidSurface[]=[];
  let nextSplash=0;
  let lavaInView=false;
  lava.onAfterRender=()=>{lavaInView=true;};
  let waterRevision=-1,lavaRevision=-1;
  const avatar=miner();
  const texture=glowTexture();
  const markers=game.pickups.map(p=>pickupMarker(p.kind,texture));
  const rollBall=gearModel('roll'), pack=gearModel('jet'), bit=gearModel('drill');
  const exhaust=glow(texture,0x68dbef,.45,1.3,0,0,0,.9);
  scene.add(...markers,rollBall,pack,bit,exhaust);
  pack.scale.setScalar(.68);
  const loadout=document.querySelector<HTMLElement>('#loadout')!;
  const slots=new Map<Upgrade,HTMLElement>();
  const fuel=document.querySelector<HTMLElement>('#fuel')!;
  const tank=document.querySelector<HTMLMeterElement>('#tank')!;
  const oxygen=document.querySelector<HTMLElement>('#oxygen')!;
  const air=document.querySelector<HTMLMeterElement>('#air')!;
  const touchJump=document.querySelector<HTMLButtonElement>('#touch-jump')!;
  const touchTool=document.querySelector<HTMLButtonElement>('#touch-tool')!;
  const toolButtons=document.querySelectorAll<HTMLButtonElement>('[data-tool]');
  const drillButton=document.querySelector<HTMLButtonElement>('[data-tool="drill"]')!;
  const nearest=document.querySelector<HTMLElement>('#nearest')!;
  const touchGear=document.querySelectorAll<HTMLButtonElement>('[data-gear]');
  const touch=window.matchMedia('(pointer:coarse)').matches;
  const touchKeys={roll:'Roll',spin:'Move + Jump',jet:'Fly',drill:'Loadout'};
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
  scene.add(terrain,water,lava,avatar.group,poolGlow,lamp,
    glow(texture,0x90d5bb,17,14,9,SHELF+6,-9,.22),
    glow(texture,0xffbb69,2.0,2.5,26,SHELF+1.3,-2,.2));
  const bracketPoints:number[]=[];
  for(const [x,y] of [[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]]) {
    bracketPoints.push(x*.94,y*.94,0,x*.58,y*.94,0,x*.94,y*.94,0,x*.94,y*.58,0);
  }
  const bracketGeom=new T.BufferGeometry();
  bracketGeom.setAttribute('position',new T.Float32BufferAttribute(bracketPoints,3));
  const reticle=new T.LineSegments(bracketGeom,new T.LineBasicMaterial({color:0xffe2a8}));scene.add(reticle);
  const moteCount=18;
  const motes=new T.InstancedMesh(new T.OctahedronGeometry(.034),new T.MeshBasicMaterial({color:0xffbd64}),moteCount);
  motes.boundingSphere=new T.Sphere(new T.Vector3(26,SHELF+.7,.8),4.3);
  const fragments=new T.InstancedMesh(new T.BoxGeometry(.09,.08,.08),new T.MeshBasicMaterial(),256);
  fragments.frustumCulled=false;
  scene.add(motes,fragments);
  const transform=new T.Matrix4(),scale=new T.Vector3();
  const debrisColor=new T.Color(0xdfa877),steamColor=new T.Color(0xabcbc8),splashColor=new T.Color(0xa6eff1);
  const bursts:{x:number;y:number;z:number;vx:number;vy:number;life:number;angle:number;color:T.Color;gravity:number;stretch:number}[]=[];
  function burst(x:number,y:number,steam:boolean) {
    for(let i=0;i<8 && bursts.length<fragments.instanceMatrix.count;i++) {
      bursts.push({x,y,z:1,color:steam?steamColor:debrisColor,gravity:steam?1.3:9,stretch:1,
        angle:0,vx:(Math.random()-.5)*3,vy:1.6+Math.random()*2,life:.45+Math.random()*.2});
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
    camera.position.set(focus,focusY+5,35);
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
  const pointer=new T.Vector2(),hit=new T.Vector3(),facePlane=new T.Plane(new T.Vector3(0,0,1),-.66);
  let pointerMode=false,pressed=false,seenRevision=-1,flowFrame=0,time=0,last=0,acc=0,lastPhase=-1,messageUntil=0;
  let tool:Tool='pickaxe', drillTap=false;
  let swing:{x:number;y:number;facing:number;angle:number;tick:number} | undefined;
  let lastSolid=game.cave.solid.slice();
  function verticalAim() {
    return Number(held.has('KeyW')||held.has('ArrowUp'))-Number(held.has('KeyS')||held.has('ArrowDown'));
  }
  function pointerHit() {
    raycaster.setFromCamera(pointer,camera);
    return raycaster.ray.intersectPlane(facePlane,hit);
  }
  function target() {
    if(pointerMode && pointerHit()) return {x:Math.floor(hit.x),y:Math.floor(hit.y)};
    const vertical=verticalAim();
    const horizontal=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
    const dx=vertical ? horizontal : game.facing;
    const length=Math.hypot(dx,vertical)||1;
    return game.keyboardTarget(dx/length,vertical/length);
  }
  function updateToolHud() {
    drillButton.disabled=!game.owned.has('drill');
    drillButton.title=drillButton.disabled ? 'Find the Drill pickup to unlock' : 'Equip Drill';
    for(const button of toolButtons) button.setAttribute('aria-pressed',String(button.dataset.tool===tool));
    touchTool.disabled=tool==='hands';
    touchTool.textContent=tool==='drill' ? 'Drill' : 'Dig';
  }
  function selectTool(next:Tool) {
    if(next===tool || (next==='drill' && !game.owned.has('drill'))) return;
    tool=next;swing=undefined;pressed=drillTap=false;
    held.delete('KeyE');held.delete('KeyX');
    updateToolHud();
  }
  for(const button of toolButtons) button.onclick=()=>selectTool(button.dataset.tool as Tool);
  function reset() {
    game.dispose();game=new Game(seed);lastSolid=game.cave.solid.slice();
    for(const mesh of sections.values()){terrain.remove(mesh);mesh.geometry.dispose();}
    sections.clear();focusY=SPAWN.y+1.5;
    seenRevision=-1;lastPhase=-1;focus=SPAWN.x+1;pointerMode=pressed=false;held.clear();
    bursts.length=0;waterSurfaces=[];nextSplash=0;ripples.clear();
    tool='pickaxe';swing=undefined;drillTap=false;updateToolHud();
    messageUntil=0;status.textContent='';placeCamera();canvas.focus({preventScroll:true});
  }
  const keys=['KeyA','KeyD','KeyE','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyR',
    'ShiftLeft','ShiftRight','KeyF','KeyX',...Object.keys(TOOL_KEYS)];
  function startSwing() {
    if(tool!=='pickaxe' || swing || game.rolling || game.digCooldown>0) return;
    const t=target();
    const p=game.player.translation();
    if(!game.cave.canDig(t.x,t.y,p.x,p.y)) return;
    const dx=t.x+.5-p.x,dy=t.y+.5-p.y-.035;
    swing={...t,facing:Math.abs(dx)>.12 ? Math.sign(dx) : game.facing,angle:Math.atan2(dy,Math.abs(dx)),tick:0};
  }
  function updateSwing() {
    if(game.rolling) swing=undefined;
    if(!swing) return;
    swing.tick++;
    if(swing.tick===STRIKE_TICK && game.dig(swing.x,swing.y)) burst(swing.x+.5,swing.y+.5,false);
    if(swing.tick>=SWING_TICKS) swing=undefined;
  }
  function useTool() {
    if(tool==='drill') drillTap=true;
    else startSwing();
  }
  function keyDown(code:string) {
    if(code==='Space' && !held.has(code)) game.jump();
    if(code==='KeyE'){
      pointerMode=false;
      if(!held.has(code)) useTool();
    }
    if(code==='KeyX' && !held.has(code)) {
      pointerMode=false;
      selectTool('drill');
      if(tool==='drill') drillTap=true;
    }
    held.add(code);
  }
  window.addEventListener('keydown',e=>{
    if(!keys.includes(e.code) || (e.target instanceof HTMLButtonElement && e.code==='Space')) return;
    e.preventDefault();
    if(e.code==='KeyR'){if(!e.repeat) reset();return;}
    if(TOOL_KEYS[e.code]){if(!e.repeat) selectTool(TOOL_KEYS[e.code]);return;}
    if(e.repeat && (e.code==='KeyE' || e.code==='KeyX')) return;
    keyDown(e.code);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  function clearInput(){held.clear();pressed=drillTap=false;last=0;acc=0;}
  window.addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',clearInput);
  function point(e:PointerEvent) {
    const r=canvas.getBoundingClientRect();
    pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    pointerMode=true;
  }
  canvas.addEventListener('pointermove',point);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0) return;
    point(e);pressed=true;canvas.setPointerCapture(e.pointerId);canvas.focus();useTool();
  });
  canvas.addEventListener('lostpointercapture',()=>{pressed=false});
  canvas.addEventListener('pointerleave',()=>{if(!pressed)pointerMode=false});
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-key]')){
    const code=button.dataset.key!;
    button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keyDown(code)};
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
    const respawns=game.respawns, ownedBefore=game.owned.size;
    while(acc>=STEP) {
      const axis=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
      if(axis) game.facing=axis;
      const usingTool=pressed||held.has('KeyE');
      if(usingTool) startSwing();
      updateSwing();
      const drill=tool==='drill' && (usingTool || drillTap || held.has('KeyX'));
      drillTap=false;
      const aimed=drill && pointerMode && !game.drillDirection ? pointerHit() : null;
      const before=waterSurfaces.length && time>=nextSplash ? game.player.translation() : undefined;
      const drillOrigin=aimed && (before ?? game.player.translation());
      const respawnCount=game.respawns;
      game.step(axis,{
        roll:held.has('ShiftLeft')||held.has('ShiftRight'),
        jet:held.has('KeyF'),drill,drillAim:aimed && drillOrigin ? {x:aimed.x-drillOrigin.x,y:aimed.y-drillOrigin.y} : undefined,
        swim:held.has('Space') || held.has('KeyW') || held.has('ArrowUp'),vertical:verticalAim()
      });
      if(respawnCount!==game.respawns) swing=undefined;
      if(before && respawnCount===game.respawns) {
        const after=game.player.translation();
        const vx=(after.x-before.x)/STEP,vy=(after.y-before.y)/STEP;
        if(Math.hypot(vx,vy)>.35) {
          // Sample the base of the current form at both ends of the step.
          const feet=game.rolling ? .42 : .78;
          const crossing=waterCrossing(waterSurfaces,{x:before.x,y:before.y-feet},{x:after.x,y:after.y-feet});
          if(crossing) {
            splash(crossing.x,crossing.y,crossing.cap,crossing.entering,vx,vy);
            nextSplash=time+.075;
          }
        }
      }
      acc-=STEP;flowFrame++;
    }
    if(game.owned.size>ownedBefore) {
      const kind=Array.from(game.owned).pop()!;
      updateToolHud();
      const touchHint={roll:'Hold Roll and steer to gather speed.',spin:'Move as you tap Jump to spin.',
        jet:'Hold Fly to thrust. Land and release to refuel.',drill:'Select Drill in the loadout, then aim and hold Drill.'};
      status.textContent=upgrades[kind].name+' acquired. '+(touch ? touchHint[kind] : upgrades[kind].hint);
      messageUntil=time+4;
    }
    if(respawns!==game.respawns){
      status.textContent=game.respawnReason==='oxygen' ? 'Out of oxygen. Back on the bank.' : 'Back on the bank';
      messageUntil=time+1.4;
    }
    if(messageUntil && time>messageUntil){status.textContent='';messageUntil=0;}
    const p=game.player.translation(),v=game.player.linvel();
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
        burst(i%WIDTH+.5,Math.floor(i/WIDTH)+1,true);
      lastSolid.set(game.cave.solid);seenRevision=game.cave.revision;
    }
    if(flowFrame>=3||changed){
      if(changed || waterRevision!==game.cave.waterRevision) {
        const patches=fluidPatches(game.cave.water,game.cave.solid,WIDTH,HEIGHT,0);
        waterSurfaces=patches.flatMap(patch=>patch.surface ? [patch.surface] : []);
        water.geometry.dispose();water.geometry=liquidGeometry(patches);
        waterRevision=game.cave.waterRevision;
      }
      if(changed || lavaInView || lavaRevision!==game.cave.lavaRevision) {
        lava.geometry.dispose();
        lava.geometry=liquidGeometry(fluidPatches(game.cave.lava,game.cave.solid,WIDTH,HEIGHT,time,true),true);
        lavaRevision=game.cave.lavaRevision;
      }
      flowFrame=0;
    }
    fragments.count=0;
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];b.life-=dt;
      if(b.life<=0){bursts.splice(i,1);continue;}
      b.vy-=dt*b.gravity;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=dt*3;
      const size=Math.min(1,b.life*4);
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
    avatar.group.position.set(p.x,p.y,1);
    avatar.group.visible=!game.rolling;
    avatar.group.rotation.z=game.spinning ? avatar.group.rotation.z-game.facing*dt*14 : 0;
    rollBall.visible=game.rolling;
    rollBall.position.set(p.x,p.y,1);
    rollBall.rotation.z-=v.x*dt/.43;
    pack.visible=game.owned.has('jet') && !game.rolling && !game.spinning;
    pack.position.set(p.x-.28*game.facing,p.y+.03,.99);
    exhaust.visible=game.jetting;
    exhaust.position.set(pack.position.x,p.y-.58,1.05);
    exhaust.scale.y=1+.22*Math.sin(time*42);
    bit.visible=tool==='drill' && !game.rolling && !game.spinning;
    if(bit.visible) {
      bit.rotation.order='ZYX';
      const dir=game.drillDirection;
      if(dir) {
        bit.position.set(p.x+dir.x*.66,p.y+dir.y*.66,1.26);
        bit.rotation.z=Math.atan2(dir.y,dir.x);bit.rotation.x+=dt*24;
        bit.scale.setScalar(1);
      } else {
        bit.position.set(p.x+.66*game.facing,p.y-.12,1.24);
        bit.rotation.z=game.facing>0 ? -.14 : Math.PI+.14;bit.rotation.x=0;
        bit.scale.setScalar(.68);
      }
    }
    const facing=swing?.facing ?? game.facing;
    avatar.group.scale.x=facing;
    avatar.boots.forEach((boot,i)=>{
      if(game.inWater && !game.grounded) boot.rotation.z=Math.sin(time*19+i*Math.PI)*.46;
      else if(game.grounded) boot.rotation.z=Math.sin(time*16+i*Math.PI)*Math.min(.5,Math.abs(v.x)*.1);
      else boot.rotation.z=.16*(i?1:-1);
    });
    avatar.pickaxe.visible=tool==='pickaxe';
    const restingArm=tool==='hands' ? -1.32 : tool==='drill' ? -.32 : -.64;
    avatar.arm.rotation.z=restingArm;
    if(swing) {
      const tick=swing.tick+acc/STEP;
      const strike=swing.angle;
      const windup=strike+1.38;
      const followThrough=strike-.42;
      if(tick<2) avatar.arm.rotation.z=T.MathUtils.lerp(restingArm,windup,tick/2);
      else if(tick<STRIKE_TICK) avatar.arm.rotation.z=T.MathUtils.lerp(windup,strike,((tick-2)/(STRIKE_TICK-2))**2);
      else if(tick<STRIKE_TICK+3) avatar.arm.rotation.z=T.MathUtils.lerp(strike,followThrough,(tick-STRIKE_TICK)/3);
      else avatar.arm.rotation.z=T.MathUtils.lerp(followThrough,restingArm,(tick-STRIKE_TICK-3)/(SWING_TICKS-STRIKE_TICK-3));
    }
    lamp.position.set(p.x+.24*facing,p.y+.54,1.38);
    lamp.visible=!game.rolling && !game.spinning;
    const follow=Math.max(Math.min(halfWidth-1,WIDTH/2),Math.min(Math.max(WIDTH-halfWidth+1,WIDTH/2),p.x+1));
    const ease=1-Math.exp(-dt*5);
    focus+=(follow-focus)*ease;
    focusY+=(p.y+1.5-focusY)*ease;
    placeCamera();
    const t=target();
    reticle.visible=tool!=='hands' && game.cave.canDig(t.x,t.y,p.x,p.y);
    reticle.position.set(t.x+.5,t.y+.5,.71);
    canvas.style.cursor=pointerMode&&reticle.visible?'crosshair':'default';
    updateHud();
    ripples.update(time);
    lavaInView=false;
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(err=>{
  console.error(err);
  status.textContent='The cave could not start. Enable WebGL 2 or hardware acceleration, then reload.';
});
