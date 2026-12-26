# Expedition opening playtests

For the later combat changes and browser runs, see the [Expedition boss playtest](expedition-boss-playtest.md).

The fresh runs used the game simulation at 60 steps per second, starting empty-handed. Scripts supplied movement and triggered gameplay actions such as jumping, digging and striking. No teleports, equipment grants or damage immunity were used on these runs. Separate checks used staged positions for specific movement, death and save cases. Timings reflect scripted play and do not estimate a new player's completion time.

## 1. Starting mine and Silk Hollow

On seed 1479, collect the shovel, explore the side pocket for a fourth heart, get the pickaxe and descend through the timber floor. On seed 42, skip the heart for the three-heart route. Defeat the Queen, collect Ball in her chamber and roll out without Boost. All three measured routes below reached the forest without dying.

The old Timberworks gallery allowed a dig east toward the wizard. Tests now excavate all material available to the shovel and then to the pickaxe, and check that the starting area stays enclosed. Additional checks cover crouching at the low passages, death and reloading around the Ball pickup.

## 2. Forest and Bristleback

On seed 1479, roll through the roots, climb the canopy, dig out the optional fifth heart, take the zip line and collect Spin Jump. Camp near the lair, jump over the charge and attack from behind. Bristleback awarded a full Bearskin Armour charge. The captain later consumed it. Save checks cover spent armour and campfire recovery.

## 3. Coast and Black Gale

Spin Jump clears the high shelf on the way west. A boosted launch used to skip this jump. The ladder passage now interrupts the run-up, and the underground bolt opens from the beach side. Tests cover both roll speeds and the underground approach.

Cross both sinking logs and swim under the ledge to collect Gravity Boots. At the bubble current, sink with boots on, walk beneath the sea wall, then switch them off to surface at the ship ladder. The trip used starting oxygen with no grapple. On seed 42 the six-heart route also turns back under the arch, refills oxygen and retries. The unweighted dive failed to cross. The ship shortcut stayed open through death and reload. A separate dodge test avoided both the pistol and grenade at full speed.

## 4. Balance and campaign continuity

Each row shows one successful attempt, timed from arena activation through the killing hit. Counts are damage-dealing strikes. The player used the basic pickaxe and could switch to the shovel when the Queen stole it. Heart totals are snapshots at entry and victory. Armour is separate.

| Seed and route | Boss | Hearts | Strikes | Seconds |
| --- | --- | --- | ---: | ---: |
| 1479, bear first | Queen | 4 → 3 | 42 | 48.5 |
| | Bristleback | 5 → 5 | 22 | 31.0 |
| | Black Gale | 5 → 5, armour spent | 32 | 30.0 |
| 1479, captain first | Queen | 4 → 2 | 28 | 33.8 |
| | Black Gale | 5 → 4 | 32 | 30.0 |
| | Bristleback | 5 → 5 | 22 | 31.0 |
| 42, no extra hearts | Queen | 3 → 2 | 28 | 33.8 |
| | Black Gale | 3 → 2 | 32 | 30.0 |
| | Bristleback | 3 → 3 | 22 | 31.0 |

All three openings had zero deaths. The bear-first run continued through the Pharaoh, Serpent and Yeti, fitted all three runes and defeated the wizard, king and final demon in 22m 57s of simulation time with zero deaths. Version 29 migration tests check earned Spin Jump, collected hearts and access to a previously cleared ship.

Replay the opening routes with `node --experimental-strip-types --test --test-name-pattern="opening guardians" tests/open-world.test.mjs`. These regression cases cover the five-heart bear-first route and the three- and six-heart captain-first routes. The full campaign timing came from a separate local test run.
