import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, WIDTH, HEIGHT, SHELF, Material } from '../src/cave.ts';
import { generate } from '../src/generator.ts';
import { contour } from '../src/contour.ts';
import { Game } from '../src/game.ts';

await RAPIER.init();

test('seeded cave layouts vary beyond the starting grotto and retain a solid rim', () => {
  const first = generate(1479), other = generate(1480);
  assert.deepEqual(first, generate(1479));
  let different = 0;
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    const i = x + y * WIDTH;
    if (x > 35 && !!first[i] !== !!other[i]) different++;
    if (!x || !y || x === WIDTH-1 || y === HEIGHT-1) assert.equal(first[i], Material.Bedrock);
  }
  assert.ok(different > 300);
});

test('all Unity square masks have the expected filled area and contour count', () => {
  const areas = [0,.125,.125,.5,.125,.75,.5,.875,.125,.5,.75,.875,.5,.875,.875,1];
  for (let mask = 0; mask < 16; mask++) {
    const solid = Uint8Array.from([1,2,8,4], bit => Number(!!(mask & bit)));
    const {faces, edges} = contour(solid, 2, 2, 0, 0, 0);
    let twiceArea = 0;
    for (const polygon of faces) for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i+1) % polygon.length];
      twiceArea += a.x*b.y - b.x*a.y;
    }
    assert.equal(Math.abs(twiceArea)/2, areas[mask]);
    assert.equal(edges.length, [0,15].includes(mask) ? 0 : [5,10].includes(mask) ? 2 : 1);
  }
});

test('mining at a four-chunk junction refreshes every touching contour', () => {
  const cave = new Cave();
  const x = 16, y = 16, i = x + y*WIDTH;
  assert.ok(cave.solid[i] > Material.Bedrock);
  const before = new Map(cave.chunks);
  for (let n=0; n<3 && cave.solid[i]; n++) cave.dig(x,y,x+.5,y+.5);
  assert.equal(cave.solid[i], Material.Air);
  const after = cave.chunks;
  for (const id of [0,1,cave.columns,cave.columns+1]) assert.notEqual(after.get(id),before.get(id));
  assert.equal(after.get(3),before.get(3));
});

test('the miner runs up the starter slope and excavates a traversable tunnel across a chunk seam', () => {
  const game = new Game();
  try {
    for (let i=0;i<50;i++) game.step(0);
    const base = game.player.translation().y;
    assert.ok(game.grounded);
    for (let i=0;i<35;i++) game.step(1);
    assert.ok(game.player.translation().y > base+1);
    const original = game.cave.solid.slice();
    let reachedExcavation = false;
    for (let i=0;i<550;i++) {
      const tile = game.keyboardTarget(1,0);
      game.dig(tile.x,tile.y);
      game.step(1);
      const p=game.player.translation(), cell=Math.floor(p.x)+Math.floor(p.y)*WIDTH;
      if (p.x>48 && original[cell] && !game.cave.solid[cell]) reachedExcavation = true;
    }
    assert.ok(reachedExcavation);
    assert.ok(game.cave.mined>10);
    assert.equal(game.respawns,0);
    assert.ok(game.player.translation().y > SHELF-10);
  } finally { game.dispose(); }
});
