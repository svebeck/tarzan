import assert from 'node:assert/strict';

// Route timers count playable frames. Wait out the cinematic without moving
// or stealing the first input of the next section.
export function finishBoss(game){
  const scene=game.bossEnding;
  assert.ok(scene);
  for(let i=0;i<210 && game.bossEnding;i++){
    if(scene.arena)assert.ok(!game.expedition.won.has(scene.id));
    game.step(0);
  }
  assert.equal(game.bossEnding,undefined);
  assert.ok(scene.age>=scene.duration);
  for(let i=0;i<30 && game.rewardReveal;i++)game.step(0);
  assert.equal(game.rewardReveal,undefined);
}
