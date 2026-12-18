import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { PatrolMonster } from '../src/patrol-monster.ts';
import { forestEnemy } from '../src/forest-enemies.ts';
import { jungleEnemy } from '../src/jungle-art.ts';
import { islandEnemy } from '../src/island-enemies.ts';
import { patrolSpiderModel } from '../src/spider-art.ts';
import { trollModel } from '../src/troll-art.ts';
import { batModel } from '../src/bat-art.ts';
import { desertEnemy } from '../src/desert-enemies.ts';
import { castleEnemy } from '../src/castle-enemies.ts';

await RAPIER.init();

test('a bandit draws back behind the hood, hits at full reach and follows through on either side',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>delete globalThis.document);
  for(const facing of [-1,1]) {
    const enemy=new PatrolMonster('bandit',{x:0,y:0,left:-5,right:5});
    const rig=forestEnemy('bandit');
    enemy.beginAttack(facing);
    const blade=rig.group.getObjectByName('bandit-sword');
    function tip(offset) {
      rig.update(enemy,0,enemy.rules.windup+offset);
      return blade.localToWorld(blade.position.clone().set(1/22,21/22,0));
    }
    assert.ok(tip(-.15).x*facing<-.6);
    const contact=tip(0);
    assert.ok(Math.abs(contact.x*facing+.32-enemy.rules.reach)<.09);
    assert.ok(contact.y>.45 && contact.y<enemy.rules.attackHeight);
    assert.ok(tip(.08).y<.24);
  }
});

test('enemy rigs keep their size through the fade and restore their original materials on reuse',t=>{
  // Pose and uniform checks need the canvas and image loader, but no GPU.
  globalThis.document={
    createElement:()=>({getContext:()=>({fillRect(){}})}),
    createElementNS:()=>({addEventListener(){}})
  };
  t.after(()=>delete globalThis.document);
  const world=new RAPIER.World({x:0,y:-25});
  t.after(()=>world.free());
  world.createCollider(RAPIER.ColliderDesc.cuboid(20,1).setTranslation(0,-1));
  world.step();
  const castle=['swordsman','axeman','archer','vampire'];
  for(const kind of [...castle,'cactus','mummy','bat','pirate','gunner','crab','wolf','bandit','monkey','snake','piranha','crocodile','spider','webSpider','troll']) {
    const island=['pirate','gunner','crab'].includes(kind);
    const view=castle.includes(kind) ? castleEnemy(kind) : kind==='cactus'||kind==='mummy' ? desertEnemy(kind) :
      kind==='bat' ? batModel() : island ? islandEnemy(kind) : kind==='wolf'||kind==='bandit' ? forestEnemy(kind) :
      kind==='troll' ? trollModel() : kind==='spider'||kind==='webSpider' ? patrolSpiderModel(kind==='webSpider') : jungleEnemy(kind);
    const root=island ? view.group.children[0] : view.group;
    const area={x:0,y:0,left:-5,right:5};
    const enemy=new PatrolMonster(kind,area);
    view.update(enemy,0,0);
    const size=root.scale.clone();
    const original=new Map();
    root.traverseVisible(node=>{if(node.isMesh) original.set(node,node.material);});
    enemy.hearts=1;
    enemy.hit(1,'pickaxe');
    let sawFade=false;
    for(let tick=0;tick<80 && enemy.visible;tick++) {
      enemy.step(world,1/60);
      view.update(enemy,tick/60,0);
      if(!enemy.visible || enemy.fade===0) continue;
      assert.deepEqual(root.scale,size,kind);
      const mesh=[...original.keys()].find(node=>node.material!==original.get(node));
      assert.ok(mesh?.material.transparent,kind);
      const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
      mesh.material.onBeforeCompile(shader);
      assert.equal(shader.uniforms.deathGrey.value,1,kind);
      assert.equal(shader.uniforms.deathFade.value,enemy.fade,kind);
      sawFade=true;
    }
    assert.ok(sawFade && !view.group.visible,kind);
    view.update(new PatrolMonster(kind,area),0,0);
    for(const [mesh,material] of original) assert.ok(mesh.material===material,kind);
  }
});
