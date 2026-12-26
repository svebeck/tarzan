# Expedition overnight sessions

## Phase 9 · 26 December 2026

Started at 04:00 Stockholm time. The checkout already contained the earlier Expedition work. No user save was opened. No commit, push or upload.

### Changes

- Expedition finishes climbing the final fraction of a rung when turning sideways. A blocked head check cancels the assist. Midway exits still work.
- The Thermo Suit snuffs residual fire on safe ground. Sustained lava still overheats the suit after nine seconds, or fourteen with lining.
- Two three-tile rises lead from Spin Jump to Bristleback. The player can still turn west for the beach first.
- The broken jungle shrine has a high route off the first vine. A missed swing leaves a ladder and four jumps through the fig. The eastern ladders lead to the fire. The portal sits inside a recess at the base.
- Snow-capped crystal ledges and glowcaps lead down to the lower fire. A four-gold cache rewards exploring beneath the ice run. Its ID is geode. Version 32 uses the previous terrain as a merge base to preserve dug tiles.

### Rendered playtest

Fresh isolated Chrome profile, seed 1479, miner, normal damage, from the Expedition menu. Automated keyboard events from a read-only game observer. No warps, grants, invulnerability or save edits. The driver uses precise coordinates and frame timing. This measures mechanical reachability, not human discovery or difficulty. Times below are rounded game simulation times.

| Time | What happened |
|---|---|
| 2:30 | Pickaxe collected after the shovel mine and its extra heart. |
| 3:21 | Spider Queen down. Ball collected. |
| 3:27 and 3:42 | Switched to sideways early at x185 and x151, at heights 152.66 and 194.64. Cleared both lips on the first attempt. |
| 4:14–4:16 | Earned Spin Jump and made the two jumps to the lair fire. |
| 4:43 | Bristleback down. Crossed the ridge west again with Bearskin. |
| 5:48 | Climbed from the underwater passage. Released Up at 191.63 and stepped sideways onto the ship at x30. |
| 6:26 | Captain down. Grapple collected and returned east through the forest. |
| 9:07 | Pharaoh down. Drill collected. |
| 9:27–9:48 | Missed the high route, recovered on the ladder at x414 and jumped through the fig to the eastern fire. Six hearts throughout. |
| 10:23 | River Coil down. Tank and glider collected before the mountain crossing. |
| 12:11–12:24 | Yeti down. The jetpack led to the seventh heart. |
| 13:00 | Left the Frozen Observatory with the Frost Rune. |
| 13:28–13:44 | Followed all three glowcap ledges west and saved at x530 on the first attempt. No damage on descent. Six guardian seals, 24 gold, seven hearts, zero deaths. |

### Local captures

[Spin Jump](.cache/p9/15291-lair.jpg) · [Ship exit](.cache/p9/20877-ship.jpg) · [Recovery](.cache/p9/34580-figBase.jpg) · [Canopy](.cache/p9/34956-figEast.jpg) · [Shrine](.cache/p9/35065-shrine.jpg)

The browser loaded the initial Phase 9 layout. During the run I recessed the shrine portal, added timber braces and location hints, shortened the lower ledges to clear the original jet path, levelled the fire's footing and added the cache. Those refinements were checked separately with regression fixtures. The screenshots show the running version.

[First glowcap](.cache/p9/48470-glow1.jpg) · [Camp saved](.cache/p9/49462-spiresCamp.jpg) · [Glider before](.cache/p9/49017-glow2.jpg) · [Glider after Continue](.cache/p9/60009-wingCheck.jpg)

The original descent showed the miner rotating upside down while the wing was open. I switched to the hanging pose while gliding and kept spin physics unchanged. Reloaded the updated renderer on the same origin and selected Continue using the game's own saved checkpoint. Verified an upright glide and landing in Chrome. Browser closed. Logs and local input driver are in .cache/p9.log, .cache/p9/keys.log, .cache/p9.cjs and .cache/p9keys.js. Duplicate the driver with a fresh directory and port for another session. The stop file belongs to this run only.

### Checks and handoff

- Initial tests caught the blocked arch, a crystal mining obstruction, a blocked standard-fuel flight, and the outdated direct crossing test. Repaired and retested. All 884 tests passed including 53 generation seeds, both boss orders, the alternate canopy line, recovery branches, safe and blocked ladder exits, the cache and v31 save migration.
- After the final glider pose change, 127 progression and deep-world tests passed again. TypeScript and the Vite production build passed with a large-chunk warning. npm was unavailable so the package scripts' Node entry points were run directly. Build output stayed under .cache.
- The run stopped at the lower fire. The dry Ember island, overheating and lining durations were covered by regression fixtures. Verify the actual island return with earned equipment in the Phase 12 run. Also revisit the final geometry, try the beach first and check a physical controller if available.
- **Phase 9 complete. Next overnight session starts Phase 10.** Focus on earned gold, buying and using an upgrade, death and backpack recovery, and optional exploration. Keep at most three items at each shop. Phases 11 and 12 remain scheduled. Leave commits, publishing and uploads to the owner.

## Phases 10–11 · December 26, 2026

The owner switched to one live session. The overnight schedule was removed. Local changes only.

### Gold, shops and recovery

- Seed 1479, fresh headless Chrome at 800 × 500, normal damage. Keyboard driver .cache/p10.cjs and .cache/p10.js. Deliberately stopped fighting on the west haul road. Three earned gold became two in hand and one in the pack. Returned on foot from the mine fire and recovered the missing coin at x189. Took the second cache and paid all six to Mora for the Gold Lens. The new pack direction and distance work without the lens.
- Added a 14 m direction and range to nearby uncollected gold with the Lens. The dropped pack always wins. The survey map still only shows explored caches. Each of seven stalls has three items or fewer.
- Independent fresh seed 1411295839, generated through New World. Bought the Lens again after earning six. After Spin Jump it pointed down to the recovery bridge and then left to the new chest. Climbed down at x196, collected three gold and climbed back at x189. Purse moved from three to six. With three guardian rewards that detour pays for the Hidden Pocket even after buying the Lens.
- [Pack on the haul road](.cache/p10/6311-west.jpg) · [Shop](.cache/p10/shop.jpg) · [Bridge chest](.cache/p12/16220-secretDeck.jpg)

### Voices and landmarks

- Added separate one-time reactions for each of the three heroes at the shovel tree, the forest fork, the den or beach choice, the cove and the lower glowcap camp. Wait for footing and dismiss on death or boss activation. Mora responds to the lost pack, local bosses and missing runes in her existing physical shops.
- Saw the miner’s lines at the tree, forest and cove in the rendered run. Reworded his line at Spin Jump after seeing it nudged the bear route too strongly. The browser was running without hot reload. The wording change and other heroes were checked in regression tests. No Story dialogue state shared.
- [Shovel tree](.cache/p12/121-first.jpg) · [Return from the Queen](.cache/p12/14237-forest.jpg) · [Tide crossing](.cache/p12/19530-sink.jpg)

## Phase 12 · December 26, 2026

The owner asked to finish immediately. The overnight schedule was removed. All work stayed local.

### Expedition on a fresh world

Started from the menu in an isolated 800 × 500 Chrome profile. New World gave seed 1411295839. Miner with normal damage, actual keyboard actions, no equipment grants, warps or save edits. The automated driver reads game state and I adjusted its inputs during play. Boss decisions were sampled every 100 ms. Precision and advance knowledge of attacks limit what this tells us about human difficulty.

- Pickaxe at 2:09. Spider Queen first. Retrieved the optional bridge gold, earned Spin Jump, went west for Gravity Boots and defeated the captain before Bristleback. Bought Hidden Pocket for 12 gold at the oasis. Defeated the pharaoh and the serpent.
- A swim stroke interrupted the Root Spring climb and the eel killed the miner. The pocket kept five of six gold. Recovered one from the pack. An underwater ladder now takes priority over an accidental stroke during vertical climbing. Releasing Up and grabbing again worked in the running browser.
- Defeated the Yeti and used the jetpack to earn the Frost Rune. Descended the revised glowcap route to the lower fire. Drowned on the Glassworks detour to the eighth heart, then returned from that fire. Later, recovered both dropped coins by the west route through the Royal Hallway. Climbed and drilled into the gallery.
- After mining the crypt hatch, simply walking left from camp could drop through two shafts. The automated retry repeated the lethal fall seven times. Flew across in the live run. Added support at both top rungs. The regression failed before the fix and passed afterward, including both intentional descents. The patrols were removed only in this isolated physics test. The browser had hot reload off, so both new ladder fixes were verified separately in tests.
- Earned the Thermo Suit at the caldera. Reached the Ember Rune with six hearts, heat zero and no fire on the island. Crossed the remaining siphons west, got the lining and left with the same six hearts. Collected the Tide Rune and surfaced in the cathedral. Returned via the freight lift and Ball Boost. All three runes fitted and opened the vault.

[Oasis](.cache/p12/oasis.jpg) · [Lower fire](.cache/p12/55664-icecamp.jpg) · [Recovery](.cache/p12/79042-newWest.jpg) · [Ember island](.cache/p12/97806-ashore.jpg) · [Vault](.cache/p12/105527-ascend.jpg)

- Took the wizard’s key. The guards on the stairs left three hearts by the last turn. The forge camp refilled all eight. The old hint at the drill seam sent a fully equipped player back up to the crypt. It now distinguishes missing drill, missing key, sealed tungsten, exposed lock and open door. Checked separately with a regression fixture.
- Broke the seam, passed all six sockets and defeated the two knights and the king. Followed the demon through the broken floor and crossed the lava to the last camp.

### Controls and release checks

- A second isolated Chrome session on seed 1479 used a virtual standard gamepad to walk to the shovel, pause and resume. After saving through the menu and reloading the page, Continue restored the shovel at the checkpoint. Started Story, skipped the intro, walked, jumped and paused via the virtual pad. Keyboard covered Expedition. No physical gamepad, handheld or phone was tested.
- Captures and driver logs are local in `.cache/p12`, `.cache/p12.log`, `.cache/pad-shots` and `.cache/pad.log`. [Continue](.cache/pad-shots/resume.jpg) · [Story](.cache/pad-shots/jump.jpg) · [Black knights](.cache/p12/115524-royal.jpg) · [The Hollow Heart](.cache/p12/119865-hell.jpg)

### Results

- [Crown acquired](.cache/p12/122699-victory.jpg) at about 34½ minutes on the HUD. Verified 6 seals socketed, 3 runes fitted, 9 boss victories, crown held, 4 of 8 hearts and 21 gold. Twelve deaths, including seven consecutive repeats of the hatch fall. None during a boss fight. Closed the isolated session after capturing the victory.
- Approximate encounter times in seconds from combat input to defeat, excluding navigation and retries. Queen 35, captain 36, bear 25, pharaoh 36, serpent 38, Yeti 50, wizard 23, knights plus king 39, demon 54. Stonebreaker made the wizard quite short. Try the bear and wizard with a human player before increasing their health. Vharos cost four hearts.
- Over 204 windows of 600 browser frames through victory, median 57 fps and median window p95 18.3 ms. Several water crossings ran at 51–53 fps. A slower window around the return cable overlapped the regression run. Worst window p95 was 53.1 ms. Profile on target hardware without competing tests before changing rendering or simulation.
- Final TypeScript check, all 889 tests and production build passed. Node entry points were run directly. Output in `.cache/finish-prod`. Vite warned about the 3.35 MB main bundle, 1.20 MB gzipped. No deployment. Before release, try a physical controller and a human balance pass. Phases 9–12 complete.
