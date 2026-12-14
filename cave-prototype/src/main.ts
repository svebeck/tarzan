import './style.css';
import * as T from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game, STEP } from './game.ts';
import { Material, WIDTH, HEIGHT, SHELF, SPAWN } from './cave.ts';
import { cavern, facetMaterial, geology, glow, glowTexture, liquids, miner, noise, terrainMaterial } from './art.ts';
import { gearModel, pickupMarker } from './gear-art.ts';
import { upgrades, type Upgrade } from './upgrades.ts';

const canvas=document.querySelector<HTMLCanvasElement>('#cave')!;
const status=document.querySelector<HTMLElement>('#status')!;
const label=document.querySelector<HTMLElement>('#objective-label')!;
const objective=document.querySelector<HTMLElement>('#objective')!;

async function start() {
  await RAPIER.init();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-16,16,10,-10,.1,110);
  const backdrop=cavern();
  scene.add(backdrop,new T.HemisphereLight(0xffeed4,0x6d8486,2.1));
  const keyLight=new T.DirectionalLight(0xffdfa9,2.2);
  keyLight.position.set(-5,12,8);scene.add(keyLight);
  let seed=1479;
  let game=new Game(seed);
  const terrain=new T.Group(), rockSurface=terrainMaterial();
  const sections=new Map<number,T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>>();
  const fluid=new T.Mesh(liquids(game.cave,0),facetMaterial);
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
  const nearest=document.querySelector<HTMLElement>('#nearest')!;
  const touchGear=document.querySelectorAll<HTMLButtonElement>('[data-gear]');
  const touch=window.matchMedia('(pointer:coarse)').matches;
  const touchKeys={roll:'Roll',spin:'Move + Jump',jet:'Fly',drill:'Drill'};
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
  scene.add(terrain,fluid,avatar.group,poolGlow,lamp,
    glow(texture,0x90d5bb,17,14,9,SHELF+6,-9,.22),
    glow(texture,0xffbb69,2.0,2.5,26,SHELF+1.3,-2,.2));
  const bracketPoints:number[]=[];
  for(const [x,y] of [[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]]) {
    bracketPoints.push(x*.94,y*.94,0,x*.58,y*.94,0,x*.94,y*.94,0,x*.94,y*.58,0);
  }
  const bracketGeom=new T.BufferGeometry();
  bracketGeom.setAttribute('position',new T.Float32BufferAttribute(bracketPoints,3));
  const reticle=new T.LineSegments(bracketGeom,new T.LineBasicMaterial({color:0xffe2a8}));scene.add(reticle);
  const motes=new T.Group();
  const moteMat=new T.MeshBasicMaterial({color:0xffbd64});
  const moteGeo=new T.OctahedronGeometry(.034);
  for(let n=0;n<18;n++) motes.add(new T.Mesh(moteGeo,moteMat));
  scene.add(motes);
  const burstGeo=new T.BoxGeometry(.09,.08,.08);
  const bursts:{mesh:T.Mesh;vx:number;vy:number;life:number}[]=[];
  const debrisMat=new T.MeshBasicMaterial({color:0xdfa877}),steamMat=new T.MeshBasicMaterial({color:0xabcbc8});
  function burst(x:number,y:number,steam:boolean) {
    for(let i=0;i<8;i++) {
      const mesh=new T.Mesh(burstGeo,steam?steamMat:debrisMat);
      mesh.position.set(x,y,1);scene.add(mesh);
      bursts.push({mesh,vx:(Math.random()-.5)*3,vy:1.6+Math.random()*2,life:.45+Math.random()*.2});
    }
  }

  let focus=SPAWN.x+1, focusY=SPAWN.y+1.5, halfWidth=18;
  function placeCamera() {
    backdrop.position.set((focus-18.4)*.7,focusY-6.35,0);
    camera.position.set(focus,focusY+5,35);
    camera.lookAt(focus,focusY,0);camera.updateMatrixWorld();
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h;
    const halfHeight=Math.max(6.7,Math.min(11.5,17.4/aspect));
    halfWidth=halfHeight*aspect;
    Object.assign(camera,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
    camera.updateProjectionMatrix();placeCamera();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(canvas);resize();

  const held=new Set<string>(),raycaster=new T.Raycaster();
  const pointer=new T.Vector2(),hit=new T.Vector3(),facePlane=new T.Plane(new T.Vector3(0,0,1),-.66);
  let pointerMode=false,pressed=false,seenRevision=-1,flowFrame=0,time=0,last=0,acc=0,lastPhase=-1,messageUntil=0;
  let lastSolid=game.cave.solid.slice();
  function target() {
    if(pointerMode){
      raycaster.setFromCamera(pointer,camera);
      if(raycaster.ray.intersectPlane(facePlane,hit)) return {x:Math.floor(hit.x),y:Math.floor(hit.y)};
    }
    const vertical=Number(held.has('KeyW')||held.has('ArrowUp'))-Number(held.has('KeyS')||held.has('ArrowDown'));
    const horizontal=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
    const dx=vertical ? horizontal : game.facing;
    const length=Math.hypot(dx,vertical)||1;
    return game.keyboardTarget(dx/length,vertical/length);
  }
  function reset() {
    game.dispose();game=new Game(seed);lastSolid=game.cave.solid.slice();
    for(const mesh of sections.values()){terrain.remove(mesh);mesh.geometry.dispose();}
    sections.clear();focusY=SPAWN.y+1.5;
    seenRevision=-1;lastPhase=-1;focus=SPAWN.x+1;pointerMode=pressed=false;held.clear();
    for(const b of bursts) scene.remove(b.mesh);bursts.length=0;
    messageUntil=0;status.textContent='';placeCamera();canvas.focus({preventScroll:true});
  }
  const keys=['KeyA','KeyD','KeyE','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyR',
    'ShiftLeft','ShiftRight','KeyF','KeyX'];
  function digTarget() {
    const t=target();
    if(game.dig(t.x,t.y)) burst(t.x+.5,t.y+.5,false);
  }
  function keyDown(code:string) {
    if(code==='Space' && !held.has(code)) game.jump();
    if(code==='KeyE'){
      pointerMode=false;
      if(!held.has(code)) digTarget();
    }
    held.add(code);
  }
  window.addEventListener('keydown',e=>{
    if(!keys.includes(e.code) || (e.target instanceof HTMLButtonElement && e.code==='Space')) return;
    e.preventDefault();
    if(e.code==='KeyR'){if(!e.repeat) reset();return;}
    keyDown(e.code);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  function clearInput(){held.clear();pressed=false;last=0;acc=0;}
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
    point(e);pressed=true;canvas.setPointerCapture(e.pointerId);canvas.focus();digTarget();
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
    const dt=last ? Math.min((now-last)/1000,.1) : 0;last=now;acc+=dt;time+=dt;
    const respawns=game.respawns, ownedBefore=game.owned.size;
    while(acc>=STEP) {
      const axis=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
      if(axis) game.facing=axis;
      if(pressed||held.has('KeyE')) digTarget();
      game.step(axis,{
        roll:held.has('ShiftLeft')||held.has('ShiftRight'),
        jet:held.has('KeyF'), drill:held.has('KeyX'),
        vertical:Number(held.has('KeyW')||held.has('ArrowUp'))-Number(held.has('KeyS')||held.has('ArrowDown'))
      });acc-=STEP;flowFrame++;
    }
    if(game.owned.size>ownedBefore) {
      const kind=Array.from(game.owned).pop()!;
      const touchHint={roll:'Hold Roll and steer to gather speed.',spin:'Move as you tap Jump to spin.',
        jet:'Hold Fly to thrust. Land and release to refuel.',drill:'Aim and hold Drill. Release to change course.'};
      status.textContent=upgrades[kind].name+' acquired. '+(touch ? touchHint[kind] : upgrades[kind].hint);
      messageUntil=time+4;
    }
    if(respawns!==game.respawns){status.textContent='Back on the bank';messageUntil=time+1.4;}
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
    if(nearest.textContent!==next) nearest.textContent=next;
    nearest.hidden=!next;
    for(const button of touchGear) button.hidden=!game.owned.has(button.dataset.gear as Upgrade);
    fuel.hidden=!game.owned.has('jet'); tank.value=game.fuel;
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
      fluid.geometry.dispose();fluid.geometry=liquids(game.cave,time);flowFrame=0;
    }
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];b.life-=dt;b.vy-=dt*(b.mesh.material===steamMat?1.3:9);
      b.mesh.position.x+=b.vx*dt;b.mesh.position.y+=b.vy*dt;b.mesh.rotation.z+=dt*3;
      b.mesh.scale.setScalar(Math.min(1,b.life*4));
      if(b.life<=0){scene.remove(b.mesh);bursts.splice(i,1);}
    }
    for(let i=0;i<motes.children.length;i++){
      const u=(noise(i,8)+time*(.17+.12*noise(i,3)))%1;
      const x=22+noise(i,9)*8;
      const ember=motes.children[i];
      ember.visible=!!game.cave.lava[Math.floor(x)+(SHELF-1)*WIDTH];
      ember.position.set(x+.13*Math.sin(time+i),SHELF+u*1.35,.8);
      ember.scale.setScalar(Math.sin(Math.PI*u));
    }
    poolGlow.material.opacity=Math.max(.08,.38-game.cave.cooled*.025);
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
    bit.visible=game.drillDirection!==null;
    if(game.drillDirection) {
      const dir=game.drillDirection;
      bit.position.set(p.x+dir.x*.66,p.y+dir.y*.66,1.26);
      bit.rotation.order='ZYX';
      bit.rotation.z=Math.atan2(dir.y,dir.x);bit.rotation.x+=dt*24;
    }
    avatar.group.scale.x=game.facing;
    avatar.boots.forEach((boot,i)=>boot.rotation.z=game.grounded?Math.sin(time*16+i*Math.PI)*Math.min(.5,Math.abs(v.x)*.1):.16*(i?1:-1));
    avatar.tool.rotation.z=-.36+game.digCooldown*4;
    lamp.position.set(p.x+.24*game.facing,p.y+.54,1.38);
    lamp.visible=!game.rolling && !game.spinning;
    const follow=Math.max(Math.min(halfWidth-1,WIDTH/2),Math.min(Math.max(WIDTH-halfWidth+1,WIDTH/2),p.x+1));
    const ease=1-Math.exp(-dt*5);
    focus+=(follow-focus)*ease;
    focusY+=(p.y+1.5-focusY)*ease;
    placeCamera();
    const t=target();
    reticle.visible=game.cave.canDig(t.x,t.y,p.x,p.y);
    reticle.position.set(t.x+.5,t.y+.5,.71);
    canvas.style.cursor=pointerMode&&reticle.visible?'crosshair':'default';
    updateHud();renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(err=>{
  console.error(err);
  status.textContent='The cave could not start. Enable WebGL 2 or hardware acceleration, then reload.';
});
