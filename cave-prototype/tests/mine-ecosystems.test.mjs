import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w} from '../src/goldshaft.ts';
import {Game} from '../src/game.ts';
import {Cave,Material as M} from '../src/cave.ts';
import {rooted} from '../src/mine-exposure.ts';
await RAPIER.init();

function region(seed,kind){
  const mine=new Goldshaft(seed);
  mine.offset=128+64*Math.round(kind*84/64);
  const level=mine.level();
  const e=mine.ecosystems.find(e=>e.d===193+84*kind);
  assert.equal(e.kind,kind);
  const tile=(u,h)=>e.x(u)+(e.landing+h)*w;
  const plants=mine.growths.filter(g=>g.toxic && mine.ecosystemAt(g)===e);
  return {mine,level,e,tile,plants};
}

test('lower walks connect to dry supplies and the three habitats react across seeds',()=>{
  for(let seed=0;seed<8;seed++)for(let kind=0;kind<3;kind++){
    const {mine,level,e,tile,plants}=region(seed,kind);
    const cave=new Cave(seed,level.layout),{solid,water}=cave;
    const {spill:s,width:n}=e;
    assert.ok(level.patrols.some(p=>mine.ecosystemAt(p)===e));
    for(let u=e.mouth-1;u<0;u++){
      assert.ok([-1,0,1].some(h=>!solid[tile(u,h)] && !solid[tile(u,h+1)]));
    }
    assert.equal(solid[tile(n-3,-1)],M.Bedrock);
    const lowerLake=()=>{
      let total=0;
      for(let u=s+1;u<n;u++)for(let h=-13;h<=0;h++)total+=water[tile(u,h)];
      return total;
    };
    const before=lowerLake();
    const run=steps=>{for(let i=0;i<steps;i++)cave.flow(undefined,undefined,e.flow);};
    run(90);
    if(kind===1){
      assert.ok(plants.length>=5 && plants.every(g=>rooted(cave,g)));
    }
    if(kind){
      assert.equal(cave.cooled,0);
      const y=e.landing+(kind===1?0:4);
      for(let i=0;i<4;i++)cave.dig(e.x(s),y,e.x(s)+.5,y+(kind===1?0:1.8),'shovel');
    }
    run(260);
    if(!kind)assert.ok(lowerLake()>before+5);
    if(kind===1)assert.ok(plants.every(g=>!rooted(cave,g)));
    if(kind===2)assert.ok(cave.cooled>=10 && solid[tile(s,-1)]===M.Obsidian);
    assert.equal(water[tile(n-3,0)]+cave.lava[tile(n-3,0)]+solid[tile(n-3,0)],0);
  }
});

// Local starts at the spillways. Use ordinary gear, collision, oxygen,
// enemy damage and mining mechanics for the rest of the trip.
for(const [kind,name] of ['Cascade Lakes','Drowned Gardens','Steam Rift'].entries()){
  test(name+' · reach the far cache and keep the changed shore after unloading and reloading',t=>{
    const {mine,level,e,tile,plants}=region(1479,kind);
    const {spill:s,landing,side,x,width}=e;
    level.spawn={x:x(s+[2,-1,0][kind])+.5,y:landing+[0,.5,5.81][kind]};
    const game=new Game(mine.seed,level),{cave}=game;
    t.after(()=>game.dispose());
    const u=()=>(game.player.translation().x-x(0)-.5)*side;
    const h=()=>game.player.translation().y-landing;
    const step=(dir=0,jet=false,vertical=0)=>game.step(side*dir,{jet,vertical});
    if(kind===0){
      for(let i=0;i<700 && u()<e.fin+3;i++)step(1,false,h()<-9?1:0);
      assert.ok(game.inWater && u()>=e.fin+3);
      for(let i=0;i<500 && u()<width-3;i++)step(1,h()<1,1);
    }else{
      const y=kind===1?0:4;
      for(let i=0;i<60 && cave.solid[tile(s,y)];i++){
        game.dig(x(s),landing+y,'shovel');
        step(0,false,kind===1 && h()<.25?1:0);
      }
      assert.ok(!cave.solid[tile(s,y)] && mine.wear.shovel>0);
      for(let i=0;i<500;i++)step(0,false,h()<(kind===1?1:2)?1:0);
      if(kind===1){
        assert.ok(plants.every(g=>!rooted(cave,g)));
        for(let i=0;i<90;i++){
          game.dig(x(s),landing+1,'shovel');
          step(1,false,h()<.9?1:0);
        }
      }else assert.ok(cave.cooled>0);
      for(let i=0;i<800 && u()<width-3;i++){
        const target=kind===2 ? 4 : u()<s+10 ? 0 : u()<width-13 ? 6.6 : 3;
        step(1,h()<target,1);
      }
    }
    for(let i=0;i<70;i++)step();
    const id='wild/'+e.d;
    assert.ok(mine.opened.has(id) && game.grounded && game.hearts===game.maxHearts);
    const save=mine.save(game);
    const restored=new Goldshaft(mine.seed,save,mine.cuts);
    const layout=restored.level(save).layout;
    assert.ok(!restored.caches.some(c=>c.id===id));
    const offset=mine.offset;
    mine.shift(cave,offset+512);
    mine.shift(cave,offset);
    for(const field of ['solid','water','lava'])assert.deepEqual(cave[field],layout[field]);
    if(kind===2)assert.equal(cave.solid[tile(s,-1)],M.Obsidian);
    if(kind===1)assert.ok(plants.every(g=>!rooted(cave,g)));
  });
}

test('one resident per habitat with distinct passive movement and persistent kills',t=>{
  for(const [kind,species] of ['rimebell','capling','cinderRay'].entries()){
    const {mine,level,e}=region(1479,kind);
    const locals=level.patrols.filter(p=>mine.ecosystemAt(p)===e);
    assert.deepEqual(locals.map(p=>p.kind),[species]);
    const home=locals[0];
    level.spawn={x:home.x-2,y:home.y+1};
    const game=new Game(mine.seed,level);
    t.after(()=>game.dispose());
    game.physics.step();
    const animal=game.monsters.find(m=>m.kind===species);
    assert.ok(animal.contactOnly && !animal.canAttack);
    const advance=(steps,dx=2)=>{
      for(let i=0;i<steps;i++)animal.step(game.physics,1/60,game.cave,{x:home.x+dx,y:home.y+1});
    };
    if(kind===0){
      advance(33);
      assert.ok(animal.y>home.y+1 && game.cave.isWaterAt(animal.x,animal.center.y));
      advance(120);
      assert.ok(animal.y<home.y+.25);
    }else if(kind===1){
      advance(12,-2);
      assert.ok(animal.hiding && animal.x===home.x);
      // Changing sides during the tell must not redirect the escape.
      advance(55,2);
      assert.ok(!animal.hiding && animal.x>home.x+.5);
    }else{
      advance(70);
      assert.ok(animal.y>home.y+2.9 && animal.x>home.x+2);
      advance(70);
      assert.ok(animal.y<home.y+.1 && animal.facing===-1);
    }
    mine.defeated(animal);
    const save=mine.save(game);
    const loaded=new Goldshaft(mine.seed,save);
    assert.ok(!loaded.level(save).patrols.some(p=>loaded.ecosystemAt(p)?.d===e.d));
  }
});

test('legacy saves adopt ecosystems below their deepest explored level',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const save={...mine.save(game),best:280,offset:192,ecosystemsFrom:undefined};
  const old=new Goldshaft(mine.seed,save);
  old.level(save);
  assert.ok(old.ecosystems.every(e=>e.d>save.best));
  assert.ok(old.ecosystems.some(e=>e.d===361));
});
