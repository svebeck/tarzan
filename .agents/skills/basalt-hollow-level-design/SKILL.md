---
name: basalt-hollow-level-design
description: Use for creating, extending, reviewing, balancing or playtesting Basalt Hollow (Tarzan cave-prototype) maps, worlds, puzzles, traversal, contextual hints, gear progression, setbacks and bosses. Check campaign-wide variety, momentum, recoverability and the real route to the exit.
---

# Basalt Hollow level design

Design around the decision the player makes. A player should be able to describe each level by what they did, even without the title or scenery. Apply this to individual rooms as well as collections of maps. Keep the requested scope. For a review, diagnose and recommend changes. Implement when requested.

## Survey the campaign

Work from `cave-prototype/`. Read the relevant map builder, runtime mechanic, story order and route tests. For a quick inventory run `node --experimental-strip-types "<skill-folder>/scripts/map-inventory.mjs" Island` from the repository root or prototype. Substitute this skill's absolute folder. Omit the world for all story maps. Output is one JSON record per map in campaign order.

The inventory reports authored markers and pickup placements. Debug gear assumes the player took previous rewards, including enemy drops. Empty input shows conditional resupply. Neither list proves a route is playable. Check cutscenes, boss rewards, transformations and active gear in the game as well.

For each proposed map, sketch a short route from spawn to the unlocked portal. Record the central discovery, shape of the route, action sequence, gear needed, failure and retry, and final payoff. Compare these with neighbouring levels and similar mechanics elsewhere. For batches, use a small comparison table before building.

## Make the solution unique

- Never repeat a solved puzzle or recognisable obstacle sequence. Reversing the path, changing the enemy, moving a key, or stretching the gaps leaves the same solution. If two routes have the same decisions in the same order, redesign one.
- Reuse controls and physics with new consequences. For example, one current can carry a raft over a waterfall. Another can power a lift the player must board before diverting the stream. Give the player a reason to observe, predict and act.
- Vary vertical climbs, descents, loops, open runs, enclosed spaces, combat and quiet discoveries. Alternate demanding stretches with places to read the next challenge. Avoid a fixed room count or rhythm. Give an alternate route a distinct cost, skill or risk.
- Show a blocked route or desirable destination early. Let scenery, moving parts and a short camera reveal suggest the cause. Give immediate visual or audible feedback when the state changes. Keep hints concise, hideable and clear of the player. A puzzle must remain readable with hints off.
- For a required mechanic, try bypassing it by walking, digging around the gate, swimming underneath, flying, grappling, rolling or taking damage. Preserve clever shortcuts that fit the brief. If a bypass erases the entire challenge, change the geometry or the objective and verify the exit condition.

## Teach one action at a time

- Give one short instruction just before the player needs it. If a button matters, show the active input scheme's icon. Keep alternate bindings in tooltips or controls help.
- When a required target is off-screen or easy to miss, put a directional marker in the world at the spot where the move works. Leave optional routes unmarked. Verify the shot or jump from the marker with normal controls on a small screen.
- Clear the cue as soon as the action succeeds. Bring it back if the player falls back and needs another try. Avoid interrupting a swing or jump with another popup.
- In The Troll Den, the ceiling beam is off-screen and a shot from the pickup hits bedrock. Place upward arrows under the beam and say “Fire the hook straight up beneath the arrows.” Hide the arrows when the hook catches.

## Plan gear as a progression

- Track guaranteed entry gear, optional carryover, local rewards and enemy drops, required uses, losses, recovery, and what reaches the next chapter. Preserve items between maps by default. Put required tools on a reachable route before the first mandatory use. Avoid needing the missing tool to fetch itself.
- Let a player see and approach a pickup before collecting it. Give the first use a safe learning opportunity, then change how the ability is applied. Plan several distinct uses before replacing its role. For the castle progression, favour shovel, pickaxe, spin jump, ball, grapple, then drill and jet pack. Aim for three or four different rooms per unlock there. Other worlds should follow their own needs.
- Use gear loss sparingly. Prefer a targeted setback when one tool would skip the intended play. Reserve losing everything for a meaningful story event. Show what happened, explain it naturally through the hero and update equipment, HUD and save state together. Give the player time to adapt before restoring gear. Check death, retry and Continue around the loss so it cannot silently discard new items or restore old ones.
- Test missing optional pickups and the strongest legitimate inventory. Ensure key drops and mandatory objects remain recoverable after a bad throw, broken crate, lost fight, or digging the wrong tile. Provide a clear retry when a puzzle intentionally commits the player.

## Design for momentum

Ball-focused maps should be longer, with a run-up, readable takeoffs, long jumps and meaningful release timing. Let the player carry speed through the route. Show the landing or give a trustworthy cue before commitment. Keep mandatory stops out of the run. Make misses recoverable near the attempt where feasible.

Measure actual launch speed, air time, landing margin and retry distance in the game's fixed-step simulation. Try early and late inputs, a slow approach and a fast approach. Vary wind and wet surfaces where relevant. Check moving-platform attachment, rope release, grip, oxygen and fuel under real conditions. A route that only passes on one scripted frame needs tuning unless the task specifically asks for that precision.

## Give each world an identity

Use the following as design constraints and inspiration, never a sequence to repeat. For world planning preserve the campaign goal of at least 20 distinct maps per environment and a signature boss per world. Keep the existing finale and story order unless the request changes them.

| World | Design opportunities |
| --- | --- |
| Caves | Undercut sand, redirect fluids, cool lava into a path, manage air and deal with web theft. |
| Mountains | Read wind, trade ice speed against snow grip, choose exposed pillars or tunnels. Give the yeti fight room for ranged attacks and a return climb. |
| Jungle | Swing flexible vines, cut blockages, use crocodiles as risky footing, redirect rising water and evade the serpent. |
| Forest | Climb through trunks, traverse hanging bridges, transfer between sagging zip lines and use elevation to escape. Teach necessary rides before advanced transfers. Bait the bear's charge to expose its back. |
| Desert | Centre puzzles on sand support, collapse and flow. Mix in quicksand, oil, storms, ruins, oasis routes and long speed courses. Let the pharaoh's summons change positioning. |
| Island | Use buoyancy, moving decks, sinking timber, rolling barrels, cannons and boarding. Make the ship approach and the captain duel play differently. |
| Castle | Reveal cracked walls, barred shortcuts, guarded keys, machinery and trap timing. Foreshadow later abilities and reward remembering a route. |

Give bosses a readable tell, a counterplay window and a distinct arena. Check that the arena supports the intended gear and that death resets boss health and hazards. Keep optional encounters and required defeats distinct.

## Waterfalls and draining rooms

- Give every interactive fall a visible source, a clear path under gravity and a believable landing. Use the actual flow for finite sources. Close the outlet or empty the source and verify the last water clears before the effect stops.
- Share the live bounds in `water-spray.ts` and `fluid-surface.ts` between spray, sound and downward force. Check the banks, the helmet, the landing and a dry gap. Ice stops the flow. Preserve ladder, grapple, spring and raft traversal. Keep decorative distant falls out of gameplay.
- Test starting, steady flow and drainage in the relevant modes. Check that the player can still escape. Keep lava and acid viscosity, heat, dilution and terrain reactions tied to the simulation.

## Integrate and prove the route

- `src/story.ts` owns story order, progression, saves and times. `src/expedition.ts` registers routes and targeted losses. Preserve saved chapter IDs. Insert new IDs explicitly where arrays derive IDs from indices. Verify display numbers, previous and next chapters, completed-save backfill, final times and the debug picker.
- Follow the relevant world builder, `src/game.ts`, and the world-specific trial or encounter code. Keep solid terrain, fluid state, physics, visible cues, portal conditions and dynamic objectives consistent. When the task adds art, also use `$basalt-hollow-pixel-art`.
- Model full runs on `tests/island-routes.test.mjs` and `tests/river-levels.test.mjs`. Start at the authored spawn with legitimate equipment. Drive normal controls through `Game.step`. Assert key state transitions and reaching an unlocked portal within a bounded time. Teleporting, granting tools, setting flags, or removing enemies can isolate a bug but cannot establish a full clear.
- Exercise failure and recovery, then check adjacent progression, restart, save and resume. Test changed geometry, timing and weather in the relevant suites. Run the existing test and build scripts for implementation work. Check input timing on keyboard, gamepad and touch when changing movement lessons or interactions. Inspect actual gameplay via the dev `?debug` picker when checking sightlines, animation, framing and control feel.
- For a world review, account for every map. Report what was simulated, visually checked or played end to end, and distinguish unverified routes. Identify repeated decisions, weak pacing, unintended skips and blockers with specific fixes. Never infer variety from different terrain hashes or completion from a passing build.
