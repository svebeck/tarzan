# Phase 8 · Expedition from a fresh start

**Completed.** The miner picked up the crown at 32:08.9 on the HUD with eight hearts, nine victories, three fitted runes, six socketed seals and six deaths. No progression blocker on this route. The build was the current working tree on top of 258f23e.

## Test conditions

Seed 1479, 800 × 500, normal damage, fresh Chrome profile. The run started at the Expedition menu with the miner and empty hands. A Playwright driver sent keyboard events to the running game. It read live position, inventory, enemy state and attack timing through a temporary development hook. I adjusted its inputs as the run progressed, using the existing route script as a walkthrough.

All travel used the game's actual movement and checkpoint respawns. No fast travel, teleportation, equipment grants, save edits, invulnerability or direct physics stepping. The driver sometimes held a direction into an obstacle while I changed the route. This tests whether the game can be completed in one continuous session. First-time navigation, human reaction time and typical completion time need a separate test.

## Route

Times are approximate game simulation minutes and seconds from the input log. The on-screen timer also counts sequences during which player input pauses.

| Time | Milestone | What happened |
| --- | --- | --- |
| 0:01–2:29 | Shovel, map, fourth heart, pickaxe | The first mine met the intended two to three minute target. Two spider hits took the miner to one heart before the fourth heart refill. |
| 3:31 | Spider Queen and Ball | The one-tile passage led back out to the forest. |
| 4:56–5:45 | Fifth heart, Spin Jump, bear, Bearskin Armour | The hidden heart came before Spin Jump. Only about four seconds separated the spin pickup and the bear encounter. |
| 6:23–7:59 | Sixth heart, Gravity Boots, captain and hook | Swam to the boots, walked the submerged route and lost three hearts getting onto the ship. Used the hook to reach the return zipline. |
| 9:18–10:42 | Ball Boost, Sun King and drill | The boost cleared the gap into the tomb. Drilling opened the exit. |
| 11:42–13:16 | River Coil, tank, glider, Yeti and jetpack | The jungle approach was short. The snow encounters and route to the summit offered more resistance. |
| 13:27–18:00 | Seventh heart, Frost Rune, eighth heart | Drilled down to the Frozen Observatory, then crossed west. The second retry led to a lower camp and the heart in the Glassworks. |
| 21:41–23:44 | Stonebreaker, Thermo Suit and Ember Rune | Recovered the backpack from the skeleton fight. The suit overheated in the lava. Burning continued on the rune island. |
| 25:13 | Tide Rune and Deepbreather | Used the air pocket under the dome. Returned via the zipline and boosted across Copper Run. |
| 26:08–27:10 | Old King's Tomb and wizard's key | The three sockets filled and the floor opened. Left the gallery once and returned for the wizard. Kept the key after dying on the stairs. |
| 29:14–29:56 | Royal Vault | All six seals socketed and the key opened the door. The king stayed seated during the guard fight. His transformation breached the floor. |
| 30:16–31:38 | Ashen Crossing and Hollow Heart | Rested at the final fire, fought Vharos, then walked west to collect the crown. The game allowed continued exploration. |

## Successful boss attempts

The input callback skips cinematics. Durations use the first logged active boss through the recorded victory, rounded to the nearest second. Sampling can miss about two seconds at engagement. The king includes both Black Knights.

| Encounter | Approx. active time | Hearts in → out | Approach |
| --- | ---: | --- | --- |
| Spider Queen | 47 s | 4 → 4 | Jump the shots and attack during rests. |
| Old Bristleback | 26 s | 5 → 5 | Jump the charge, strike from behind and punish the slam. |
| Captain Black Gale | 39 s | 3 → 3 | Crouch for shots and stabs, then step in. |
| Sun King | 43 s | 6 → 6 | Deal with the guard before hitting the Pharaoh. |
| River Coil | 32 s | 6 → 6 | Jump lunges and close during recovery. |
| Yeti | 28 s | 6 → 6 | Switch pillars on windup and repeatedly fire the hook. |
| Wizard | 23 s | 8 → 8 | Jump the cast and follow each blink with Stonebreaker. |
| Usurper King | 42 s | 8 → 7 | Drill the guards, swap to Stonebreaker during cooldown, retreat from the mace and jump the wave. |
| Vharos | 78 s | 8 → 8 | Bait the leap, jump the wave, cross behind the volley and sidestep eruptions. |

The driver knew when attacks locked and could react within one tick. During the Yeti fight it briefly attempted hook inputs up to 20 times per second. Retest with human-paced input before changing boss health. Vharos spent much of the fight near the eastern edge, often overlapping the miner during recovery. Check whether a human can read the attack poses there.

## Deaths and retries

| Time | Location | Cause | Respawn |
| --- | --- | --- | --- |
| 14:43 | West of the observatory, x534 | Ran out of flight and fell to the lower floor | Frozen Observatory |
| 17:11 | Jade Aqueduct, x439 | Troll encounter while drilling | Frozen Observatory |
| 20:34 | Copper Run, x235 | Walked into a swordsman and kept pushing against it | Crypt |
| 21:59 | Bell Foundry, x241 | Missed the descent and landed in lava | Crypt |
| 23:45 | Ember island, x211 | Continued burning after picking up the rune | Hollow Roots |
| 27:48 | Royal Catacombs, x288 | Axeman trapped the miner on the landing | Crypt |

Two combat deaths involved the driver holding movement into an enemy before I corrected its inputs. This run gives no basis for increasing boss damage or reducing regular enemy health. The real cost was repeating long stretches of traversal.

## Recommended next pass

1. **Make ladder exits forgiving.** Moving sideways just before cresting the ladder dropped the player back into the hole at x185, x151 and the ship at x30. Waiting until the very top worked. Allow a short assisted step onto a clear ledge within the final fraction of a tile. Verify that a blocked ledge still prevents the step.
2. **Make the thermal rules visible.** The Ember island cooled the suit but the miner burned to death on dry rock. The current fire logic lets flames persist until water or fast movement extinguishes them. Either let the cooled suit snuff flames on safe ground or explicitly show that the player is still burning and how to put it out. Keep the two timed dives under the Royal Foundry.
3. **Make the lower camp easier to find.** Two deaths led back to x615. The camp at x530, y26 was easy to miss above the drop. Light the descent with reflected firelight and a safe visible landing. Test reaching it on the first westbound crossing.
4. **Give new abilities time to breathe.** Try a short Spin Jump climb from the pickup to the bear camp. The jungle went from the upper ladder to the serpent in roughly eight seconds. Add a canopy traversal with a recovery path below before the river, then retime both approaches.
5. **Test a second route.** Try the beach before fighting the bear, a shop upgrade, and a return from the Ember island without dying. Try another seed and a manual controller run. This session did not cover those cases, save/reload, or every optional route.
