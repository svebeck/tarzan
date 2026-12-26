# Expedition boss playtest

Seed 1479, Chrome, 760 × 480. Each test started at the encounter with stage-appropriate gear, full health and the preceding victories set in a temporary development preview. Normal damage, movement, collision and cooldowns applied. No health refills, position changes or gear grants by the test driver during combat.

The baseline and initial retests used short timed sequences of Playwright keyboard inputs in the rendered game. The longer runs used an automated player with read-only access to live positions and attack state to time keyboard inputs. This gives it quicker reactions and more information than a person has. The runs test whether the openings work. They do not measure first-time player difficulty or represent a continuous journey from the mine. Baselines are observations from partial fights, so the final clear times have no equivalent baseline stopwatch measurement.

## Results

Times use the game clock from the staged start through boss defeat. Hearts are the player's health at the end of the successful attempt. The King includes both knights. Vharos starts as a separate encounter.

| Boss | Before | What worked after the changes | Clear | Hearts |
| --- | --- | --- | ---: | ---: |
| Spider Queen | Trading hits during the barrage left her at 30.5/42 before a reset. | Dodge three shots. Step in while she rests. Dodge the ceiling volley and punish the landing. | 45.0 s | 4/4 |
| Old Bristleback | A maul could knock the player through camp and erase damage. | Jump the rush and attack from behind. In phase two, jump the stationary slam and strike the lowered head. | 26.9 s | 5/5 |
| Captain Black Gale | Knocked off deck with 35/48 left. | Duck shots and stabs, back off for the cut and move in after the last threat. | 38.9 s | 5/5 |
| The Sun King | Repeated resets near camp, first at 48.5/54. | Dispatch the summoned guard, then hit the Pharaoh as he descends. | 26.9 s | 5/5 |
| The River Coil | Reached 42/64. A later test also exposed an arena reset. | Jump the lunge and use the longer exposed interval. Reposition during the dive. | 43.8 s | 5/5 |
| Yeti | First approach was knocked off the pillar. | Switch pillars on windup and fire the hook in the air as well as during recovery. | 36.6 s | 2/5 |
| Wizard | Driven away with 82/96 left. | Dodge the cast, close in when the staff drops and attack before the next blink. | 24.2 s | 6/6 |
| The Usurper King | Defeated the guards and brought the King to 90/120 in 23 seconds. | Jump the guards' charges, avoid the mace and jump the ground wave to exploit recovery. | 40.9 s | 4.5/6 |
| Vharos | 159/174 after 20 seconds. | Bait the leap, change sides during the volley, move off the cracks and attack between patterns. | 59.7 s | 4/6 |

The first two longer Yeti attempts ended in deaths with 7/80 and 17/80 boss health remaining. The third used the same equipment with tighter landing targets and airborne shots. The Yeti was the least forgiving fight in this set. Bristleback, the Pharaoh and the Wizard took under 30 seconds with precise inputs. Those three are worth timing with a human player before adding health.

## Loadouts

- Queen — four hearts, shovel and pickaxe.
- Bristleback — five hearts, Ball and Spin Jump added.
- Captain — Gravity Boots and one Bearskin Armour charge added.
- Pharaoh, River Coil and Yeti — the preceding kit plus grapple, then drill, then the tank respectively.
- Wizard, King and Vharos — six hearts, Bearskin Armour, jetpack, Stonebreaker and thermal protection added.

The Yeti was fought with the grapple. The other clears used the pickaxe. Separate regression tests cover camp knockback, leaving the lair deliberately, boss phases, and Story encounters. The full automated suite passed 864 tests. The production build passed with a bundle size warning.
