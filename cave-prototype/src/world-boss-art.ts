import type {BossIntro} from './boss-intro.ts';
import {BEAST_SCALE,beastPart,type BeastPart} from './beast-sprites.ts';
import * as T from 'three';
import {pixelRig} from './forest-enemies.ts';
import {deathFinish,fallPose,topple} from './death-art.ts';
import {islandEnemy} from './island-enemies.ts';
import {desertEnemy} from './desert-enemies.ts';
import type {PatrolMonster,WorldBoss} from './patrol-monster.ts';
import {panel} from './woodland-art.ts';
import {bristleback} from './bristleback-art.ts';

export function worldBossArt(kind:WorldBoss|'wildBear',burrows=false) {
  if(kind==='bear')return bristleback();
  if(kind==='captain') return islandEnemy('pirate',true);
  if(kind==='pharaoh') return desertEnemy('mummy',true);
  const {group,body,materials,piece}=pixelRig();
  const bear=kind==='wildBear';
  function part(name:BeastPart,x:number,y:number,z:number){
    const m=beastPart(name,x,y,z);
    body.add(m);materials.push(m.material);
    return m;
  }
  const hump=bear ? part('hump',-1,12,0) : null;
  const legs=bear ? [-10,-7,4,8].map((x,i)=>part('paw',x,9,i===0||i===3 ? .015 : -.04)) : [];
  const coils=bear ? [] : Array.from({length:17},(_,i)=>part('coil',0,0,-.01*i));
  const head=part(bear?'grizzly':'viper',bear?9:0,13,.05);
  const claws=bear ? piece(['....www','..hh...','....www','..hh...','....www'],14,9,.09) : null;
  const breach=bear ? [] : Array.from({length:11},()=>piece(burrows ?
    ['.kkk.','khymk','kcmbk','.kbk.'] : ['.ww.','w..L','L..G','.GG.'],0,0,.1,2));
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number,intro?:BossIntro) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    // Expedition can already have committed to a dive on its first tick.
    // Present the coiled head, then sink back into the real breach cue.
    head.visible=!enemy.dive || !!intro && intro.progress<.78;
    for(const coil of coils)coil.visible=head.visible;
    breach.forEach((b,i)=>{
      b.visible=!head.visible;
      const rise=(time*2+i*.27)%1;
      if(burrows){
        b.position.set((i%2 ? 1 : -1)*rise*.62,.1+rise*(1-rise)*(1+i%3*.55),.1);
        b.scale.setScalar(i%3===0 ? 1 : .65);
        return;
      }
      b.position.set(.56*Math.sin(13*i+rise),.08+.68*rise,.1);
      b.scale.setScalar(1-.7*rise);
    });
    const t=enemy.attackTime===null?-1:enemy.attackTime+acc*enemy.attackRate;
    const wind=intro ? intro.pose : t<0?0:Math.min(1,t/enemy.rules.windup)*(1-T.MathUtils.smoothstep(t,enemy.rules.windup-.06,enemy.rules.windup+.08));
    const smooth=T.MathUtils.smoothstep;
    const drive=smooth(t,enemy.rules.windup-.06,enemy.rules.windup+.07)*
      (1-smooth(t,enemy.rules.windup+enemy.rush-.13,enemy.rules.windup+enemy.rush));
    const recovery=smooth(t,enemy.rules.windup+enemy.rush,enemy.rules.windup+enemy.rush+.19)*
      (1-smooth(t,enemy.attackDuration-.46,enemy.attackDuration));
    const stride=enemy.stride*.24;
    const breath=Math.sin(time*3.4);
    const flash=1+enemy.hitFlash*5;
    for(const mat of materials)mat.color.setScalar(flash);
    const scale=bear ? 1.68 : BEAST_SCALE;
    group.position.set(enemy.x,enemy.y+(enemy.inSnow ? .26 : 0),1.05);
    group.scale.set(scale*enemy.facing,scale,1);
    group.rotation.z=enemy.stagger*enemy.facing*.3;
    if(hump && claws){
      // Dig in, drive from the hindquarters, then skid with the chin low.
      const bounce=(.25+.84*drive)*Math.abs(Math.sin(stride));
      const braced=enemy.attackDuration<enemy.rules.duration ? wind : 0;
      const shoulder=bounce+.28*breath-1.6*wind-1.7*recovery-braced;
      hump.position.y=(12+shoulder)/22;
      hump.rotation.z=-.12*wind-.09*drive-.12*recovery;
      head.position.set((8-2*wind+2*drive)/22,(12+shoulder-2.2*drive-1.6*recovery)/22,.05);
      head.rotation.z=.27*wind-.14*drive-.24*recovery+.035*breath;
      claws.visible=drive>.5 || braced>.35;
      claws.position.y=(5+bounce+4*braced)/22;
      legs.forEach((leg,i)=>{
        const rear=i<2,near=i===0||i===3;
        const phase=stride+(near?0:Math.PI)+(rear ? 1.65-1.25*drive : 0);
        const pace=(t<0 ? .43 : drive*.77)*(1-enemy.collapse);
        const lift=Math.max(0,Math.sin(phase))*pace*4;
        leg.rotation.z=pace*Math.cos(phase)+(rear ? -.18 : .23)*(wind+recovery);
        leg.position.y=(9+lift)/22;
        if(!near)leg.material.color.setScalar(flash*.48);
      });
    }else{
      // The neck folds back into an S, uncoils on the strike and sinks
      // towards the ground while the head is vulnerable.
      // Drop the neck onto the coils. Rotating the whole snake like a
      // biped would send the tail several tiles through the floor.
      const fall=fallPose(enemy.collapse);
      const submerge=enemy.dive && intro ? smooth(intro.progress,.61,.78) : 0;
      const rise=(8*(intro?.landing ?? 1)+6*wind-4*drive-5*recovery)*(1-fall)*(1-submerge);
      const lean=4*drive-2*wind;
      coils.forEach((coil,i)=>{
        const neck=Math.max(0,1-i/6);
        const sway=Math.sin(time*6-i*.78)*(1-fall);
        const size=1-i*.038;
        coil.position.x=(-i*(3.81-.053*i)*(1-.46*wind)+lean*neck-3*wind*Math.sin(Math.PI*neck))/22;
        coil.position.y=(4*size+rise*neck+.84*(1+sway)*size)/22;
        coil.scale.setScalar(size);
        coil.rotation.z=.14*sway;
      });
      head.position.set(lean/22,(6+rise+.85*breath*(1-fall))/22,.05);
      head.rotation.z=wind*.43-drive*.16-.21*recovery+.055*breath*(1-fall)-.48*fall;
      if(enemy.exposed)head.material.color.setRGB(flash*2.7,flash*1.85,flash*.67);
    }
    if(bear && !enemy.hearts)topple(group,enemy,.8,.42);
    if(enemy.blockFlash)head.material.color.setRGB(1+enemy.blockFlash,1+2*enemy.blockFlash,1+4*enemy.blockFlash);
    finish.enemy(enemy);
  }};
}

export function driftwoodArt(scene:T.Scene) {
  const meshes:T.Mesh[]=[];
  let logs:readonly {x:number;y:number}[]=[];
  return {set(next:typeof logs) {
    logs=next;
    while(meshes.length<logs.length) {
      const {group,piece}=pixelRig();
      const mesh=piece([
        '..kkkkkkkkkkkkkkkkkkkkkkkkkk','kkyycchpppppccccphhhppcccccckk','kpcdddcddddccpppccddddpppcpcyk',
        'kcdcccddddddccccccccdcccddccck','kdccccccccdddddddddddccccdddck','.kddddddddddddddddddddddddddk','..kkkkkkkkkkkkkkkkkkkkkkkkkk'
      ],0,0,.68,15,0);
      mesh.scale.x=1.84;
      meshes.push(mesh);scene.add(group);
    }
    meshes.forEach((mesh,i)=>mesh.visible=i<logs.length);
  },update() {
    logs.forEach(({x,y},i)=>meshes[i].position.set(x,y+.09,.68));
  }};
}

export function galleon(root:T.Group,coastal=false) {
  // The sandbox cutter has a shorter hull. Keep the source pixel grid
  // intact and fit its rail to the deck at y=95.
  const {rect:r}=coastal ? panel(root,17.5,90,-.52,24,15,24) : panel(root,75,20,-.52,48,30,12);
  const ink='#21152b',gold='#ecaa43';
  for(let i=0;i<90;i++) {
    const inset=Math.round((90-i)**2/115);
    r(16+inset,10+i,544-2*inset,1,ink);
    r(21+inset,10+i,534-2*inset,1,i%10<2?'#442039':'#7e3940');
  }
  for(const x of [140,320,463]) {
    const h=x===320?334:284;
    r(x-6,97,13,h-97,ink);r(x-4,97,6,h-97,'#874539');
    for(let i=0;i<78;i++) {
      const s=Math.floor(11*Math.sin(i/25));
      r(x-69-s,h-43-i,138+2*s,1,ink);
      r(x-66-s,h-43-i,132+2*s,1,i%26===0?'#532136':i>62?'#8f2139':'#bd3043');
      r(x-63-s,h-43-i,4,1,'#fc7e48');
    }
    if(coastal){
      for(const a of [-1,1])for(let i=0;i<78;i++){
        const w=Math.round(66+11*Math.sin(i/25));
        const edge=x+a*w;
        r(edge-(a>0?9:0),h-43-i,10,1,a>0?'#781e39':'#e54738');
        r(x+a*(w-15),h-43-i,2,1,'#88203b');
        r(x+a*(24+Math.round(4*Math.sin(i/25))),h-43-i,2,1,'#9b223b');
        if(i>57)r(edge-(a>0?20:0),h-43-i,20,1,'#692039');
      }
    }
    r(x-85,h-42,170,7,ink);r(x-84,h-39,168,2,gold);
    const flag=coastal && x===463 ? x : x-70;
    r(flag,h-8,70,31,ink);
    for(let i=0;i<2;i++) {
      const a=i?1:-1;
      for(let j=0;j<90;j++) r(x+a*j,h-41-j*2,2,3,ink);
      for(let j=0;j<20;j++) r(x-37+a*(j-10)*2,h-34+j,3,2,'#ede3be');
    }
    for(const [j,row] of ['..#####..','.#######.','##..#..##','##..#..##','.#######.','..#.#.#..'].entries())
      [...row].forEach((p,i)=>{if(p==='#')r(flag+20+i*3,h+14-j*3,3,3,'#ffe9b6');});
  }
  for(let x=34;x<550;x+=26) {r(x,100,6,22,ink);r(x,120,7,4,gold);}
  r(34,116,512,5,ink);r(34,119,512,2,gold);
  // The rear plane is hidden by the solid deck. Fit the gunwale and ports
  // to the front of the reinforced timber, below the diggable top course.
  const {rect:trim}=coastal ? panel(root,17.5,93,.72,21.5,1,44) : panel(root,75.5,26,.72,43,2,22);
  for(const y of [5,36]) {
    trim(2,y,942,5,ink);trim(3,y+1,940,3,'#9b4b28');trim(4,y+3,938,1,gold);
  }
  for(let x=12;x<940;x+=66) {
    trim(x,3,7,40,ink);trim(x+1,4,4,38,'#473449');trim(x+1,4,1,38,'#805766');
    for(const y of [6,14,30,38]) trim(x+2,y,2,2,gold);
    if(x+50>=944) break;
    for(const [radius,color] of [[12,ink],[10,'#b7612b'],[9,gold],[7,ink],[5,'#24324c']] as const) {
      for(let j=-radius;j<=radius;j++) {
        const w=Math.round(Math.sqrt(radius*radius-j*j));
        trim(x+36-w,22+j,2*w+1,1,color);
      }
    }
    trim(x+32,23,2,3,'#7aacb7');trim(x+34,26,3,1,'#b8e3cc');
    trim(x+31,30,8,1,'#fff2a3');
  }
}
