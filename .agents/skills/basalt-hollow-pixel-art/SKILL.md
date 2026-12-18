---
name: basalt-hollow-pixel-art
description: Use for all Basalt Hollow (Tarzan cave-prototype) art tasks, including creating, replacing, animating, integrating or reviewing heroes, enemies, bosses, props, terrain, backgrounds, effects, HUD and menu art. Apply the Captain Black Gale workflow to match the game's pixel style at gameplay scale.
---

# Basalt Hollow pixel art

Treat the playable heroes as the style reference and Captain Black Gale as the worked example for adapting generated artwork. Use this workflow whenever a feature adds visible art, even when the request describes a new enemy, level or item without mentioning art. Keep changes scoped to the requested assets.

## Establish the target

Paths below are relative to `cave-prototype/`. Inspect the current asset, its renderer and a representative gameplay view. Compare the subject beside a hero or nearby element. Determine the displayed dimensions, pose, silhouette, key identifying details, depth and palette before generating art. The camera in `src/render-scale.ts` currently uses 22 art pixels per tile. Account for the parent scale, especially on bosses.

## Create and integrate

- For new illustrated assets, use the built-in image generator and the imagegen skill. Keep the approved source art intact when the task only changes how it renders. Existing hand-pixelled parts, simple icons and shader effects can use the native art tools.
- For animated sprites, request a transparent sheet with separate pieces in an evenly spaced grid. Specify facing, limb orientation, clothing, equipment and which pieces must move independently. Ask for strong silhouettes, readable clusters, limited shading, a dark contour and clear padding. Avoid labels, grid lines, cast shadows and baked-in scenery. Check transparency and measure the actual bounds of each piece.
- For example, request a right-facing character with separate head, coat, horizontal sleeve and fist, legs, weapons and companion. Include only the parts that belong to this character. Keep the final source in the game's asset tree and wire it into the renderer for implementation requests.
- Follow `src/captain-sprites.ts` and `src/island-enemies.ts` for atlas regions, pivots, weapon grips and independent attachments. Reuse shared helpers or extract common rendering code when adding another sheet. Keep existing gameplay reach, hitboxes, timing and controls unless changes were requested.

## Match the pixel style

- Sample each solid sprite once at its intended on-screen resolution. Use transparent gutters, threshold alpha, ink the exposed edge with the hero outline colour and reduce interior colours to a suitable subset of `src/pixel-palette.ts`. Check the highlights after shrinking. The captain's brightness adjustment and sheet dimensions are specific to his artwork.
- Cache the result. Use nearest-neighbour minification and magnification with mipmaps disabled for pixel sprites. Keep the grid attached to each piece during animation. Check feet, hands, weapons, and companions at their attachment points.
- For terrain and scenery, match texel size, clustered shading and contrast to neighbouring art. Preserve material readability, blended transitions, parallax, and the snapped camera. Check tiling and shimmer while moving. Let distant layers recede behind silhouettes.
- For liquids, glow, weather and particles, use the same visual scale and palette while preserving transparency, depth, and soft light where intended. Check shorelines, submerged actors and hazard visibility.
- For UI and menus, match in-game sprites and frames, use crisp integer scaling where practical and keep type readable. Check character previews against gameplay.

## Verify at play size

Inspect an actual in-game capture at normal zoom with nearby art for comparison. Use the debug map selector at `?debug` where available. For moving art, check representative frames and motion, including mirrored poses and attacks when relevant. Fix muddy colours, lost details, clipping, floating parts, seams or flicker. Recheck after changes.

For integrated changes run the build and relevant tests from `cave-prototype/`. Share a screenshot or short gameplay clip when useful, and state what was verified. For concept-only work, present the concept at its intended scale without changing the game.
