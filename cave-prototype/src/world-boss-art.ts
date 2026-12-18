import * as T from 'three';
import {pixelRig} from './forest-enemies.ts';
import {deathFinish,topple} from './death-art.ts';
import {islandEnemy} from './island-enemies.ts';
import {desertEnemy} from './desert-enemies.ts';
import type {PatrolMonster,WorldBoss} from './patrol-monster.ts';
import {panel} from './woodland-art.ts';

export function worldBossArt(kind:WorldBoss) {
  if(kind==='captain') return islandEnemy('pirate',true);
  if(kind==='pharaoh') return desertEnemy('mummy',true);
  const {group,body,materials,piece}=pixelRig();
  const bear=kind==='bear';
  const legs:T.Mesh[]=[],coils:T.Mesh[]=[];
  if(bear) {
    for(const x of [-10,-6,5,9]) legs.push(piece([
      'kdddddkk','kdcdddk','kdcdddk','kdddddkk','kdsddddk','kssdddcck','kssdddhwhk','.kkkkkkkk'
    ],x,8,x===-10||x===5?.01:-.02,4));
    piece([
      '.............kk.kkk','..........kkkcckccckkk','......kkkkccccpccccddkk','..kkkkcccccccccccccddddk',
      '.kccccccdcddccdccddddddkk','kccdcddddddcddcdddddddddk','kdcddddddddddddddsdssdddk',
      'kdddsddddddddddddsdsdsddk','kdddsdsdddddddddsdssssddk','kddssdsdsddddddsdsdsssdk',
      'kddssssdsdssdsdsssssssk','.kdssskssssssssskssssk','..kssk.kkkkkkkkk.kssk','...kk.............kk'
    ],-14,18,0);
  } else {
    for(let i=0;i<17;i++) coils.push(piece([
      '..kkkkkk','.kLFFLLFk','kLFFYFFFBk','kFFYFFBGBk','kFBFFBGBGk','kBBBGGBBGk','kGccoyock','.kkkkkkk'
    ],0,0,-.01*i,4,4));
  }
  const head=piece(bear?[
    '.kkk....kkk','kcpckkkkcdk','kddccccccdk','.kccpcdccck','kdcdcdcddckk','kddkkcddkddk',
    'kddkRekkRekk','kdddkkyyppppkk','kdsdcpplhhkkk','kdssdckkkkkkk','.kssdkwrrrhwk','..ksskwkrrwk',
    '...kdkRRRRrk','....kccppcck','.....kkkkkk'
  ]:[
    '....kkkkkk','..kkLYYLFFkk','.kLYLFFFLFFLk','kLLFFBBFFBBFFk','kLFBBGFFGkkGBk',
    'kFBBGGFBkReykk','kBBGBFBGkkkFFkk','kBGGBFFccoyyyyk','.kGBGkkhkkkkkk',
    '..kGBkwrrrhwk','..kGBkwkrpwk','...kGkrrRRrk','....koyyyyk','.....kkkkk'
  ],bear?10:0,bear?12:14,.05,6,6);
  const scar=bear ? piece(['..k..k..k','.kw.kw.kw','kypkypkyp','ko.ko.ko.','k..k..k..'],-13,15,.07) : null;
  const claws=bear ? piece(['....www','..hh...','....www','..hh...','....www'],14,9,.09) : null;
  const bubbles=bear ? [] : Array.from({length:11},()=>piece(['.ww.','w..L','L..G','.GG.'],0,0,.1,2));
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    head.visible=!enemy.dive;
    for(const coil of coils)coil.visible=head.visible;
    bubbles.forEach((b,i)=>{
      b.visible=!!enemy.dive;
      const rise=(time*2+i*.27)%1;
      b.position.set(.56*Math.sin(13*i+rise),.08+.68*rise,.1);
      b.scale.setScalar(1-.7*rise);
    });
    const t=enemy.attackTime===null?-1:enemy.attackTime+acc*enemy.attackRate;
    const wind=t<0?0:Math.min(1,t/enemy.rules.windup)*(1-T.MathUtils.smoothstep(t,enemy.rules.windup-.06,enemy.rules.windup+.08));
    const rushing=t>=enemy.rules.windup && t<enemy.rules.windup+enemy.rush;
    const walk=Math.sin(enemy.stride*.39);
    if(scar && claws) {
      const exposed=t>=enemy.rules.windup+enemy.rush;
      scar.material.color.setScalar(exposed ? 1.8+.6*Math.sin(time*16) : 1);
      claws.visible=rushing;
      claws.position.y=.38+.1*walk;
      head.position.x=.46+.11*wind+.12*Number(rushing);
    }
    group.position.set(enemy.x,enemy.y,1.05);
    group.scale.set(2.1*enemy.facing,2.1,1);
    body.position.y=bear?.035*Math.abs(walk)-.09*wind:0;
    body.rotation.z=bear?-.08*wind:0;
    legs.forEach((leg,i)=>leg.rotation.z=(i%2?1:-1)*walk*(rushing?.8:.38));
    coils.forEach((coil,i)=>{
      coil.position.x=-i*.158*(1-.46*wind);
      coil.position.y=.17+Math.max(0,1-i/5)*(.39+.32*wind)+.084*Math.sin(time*6-i*.78);
      coil.scale.setScalar(1-i*.044);
    });
    head.position.y=bear?.54+.03*walk:.57+.31*wind+.06*Math.sin(time*6);
    head.rotation.z=wind*.43-(rushing?.18:0);
    if(!enemy.hearts) topple(group,enemy,.8,.42);
    for(const mat of materials) if(mat!==scar?.material) mat.color.setScalar(1+enemy.hitFlash*5);
    if(enemy.exposed)head.material.color.setRGB(3.2,2,.48);
    if(bear && enemy.blockFlash) head.material.color.setRGB(1+enemy.blockFlash,1+2*enemy.blockFlash,1+4*enemy.blockFlash);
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

export function galleon(root:T.Group) {
  // The deck collider spans x54–97. Everything below and behind it is scenery.
  const {rect:r}=panel(root,75,20,-.52,48,30,12);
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
    r(x-85,h-42,170,7,ink);r(x-84,h-39,168,2,gold);
    r(x-70,h-8,70,31,ink);
    for(let i=0;i<2;i++) {
      const a=i?1:-1;
      for(let j=0;j<90;j++) r(x+a*j,h-41-j*2,2,3,ink);
      for(let j=0;j<20;j++) r(x-37+a*(j-10)*2,h-34+j,3,2,'#ede3be');
    }
    for(const [j,row] of ['..#####..','.#######.','##..#..##','##..#..##','.#######.','..#.#.#..'].entries())
      [...row].forEach((p,i)=>{if(p==='#')r(x-50+i*3,h-14-j*3,3,3,'#ffe9b6');});
  }
  for(let x=34;x<550;x+=26) {r(x,100,6,22,ink);r(x,120,7,4,gold);}
  r(34,116,512,5,ink);r(34,119,512,2,gold);
  // The rear plane is hidden by the solid deck. Fit the gunwale and ports
  // to the front of the reinforced timber, below the diggable top course.
  const {rect:trim}=panel(root,75.5,26,.72,43,2,22);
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
