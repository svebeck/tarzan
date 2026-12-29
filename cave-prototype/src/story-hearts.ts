// Tile coordinates of one healing pickup per playable Story stage. Keeping
// these authored makes their locations independent of equipment and seed.
export const storyHearts:Readonly<Partial<Record<number,readonly [number,number]>>>={
  1: [6,26], // The Burrow
  2: [12,30], // The Sluice
  5: [18,20], // The Buried Steps
  6: [41,28], // The Long Seam
  12: [46,24], // The Old Quarry
  7: [18,18], // The Drowned Grotto
  8: [19,29], // The Ember Crossing
  13: [41,12], // Sandfall Cavern
  3: [14,24], // The Troll Den
  9: [47,28], // The Hanging Gallery
  10: [21,18], // The Flooded Mine
  11: [19,36], // The Cinder Shaft
  14: [55,7], // The Split Basin
  15: [6,32], // The Tollworks
  16: [47,34], // The Twin Sluices
  100: [6,27], // Lantern Drift
  101: [16,15], // The Drowned Bell
  102: [79,34], // The Ember Vault
  103: [65,31], // The Last Fault
  17: [70,43], // The Wizard’s Lock
  18: [46,37], // Whitecap Pass
  19: [40,44], // Gale Ridge
  20: [56,48], // The Frozen Divide
  21: [65,25], // Frostfang Hollow
  22: [61,29], // The Avalanche Run
  23: [55,46], // The Icicle Vault
  24: [43,49], // Cloudspire Crossing
  120: [51,39], // Needle Pass
  121: [45,20], // The Meltwater Shelf
  122: [35,25], // Cracked Glacier
  123: [65,16], // The Blue Quarry
  124: [46,39], // Cold Snap
  125: [49,32], // The Hanging Drift
  126: [45,34], // Frozen Beacon
  127: [44,52], // Bearskin Tarn
  128: [60,42], // Knife Ridge
  129: [20,42], // Glasswater
  130: [25,41], // Whiteout Watch
  131: [58,55], // The North Face
  39: [59,46], // Frostbite Summit
  25: [49,26], // Jungle Swamp
  33: [87,43], // Howler Heights
  34: [67,31], // Blackwater Lock
  35: [10,50], // Thorncoil Temple
  140: [60,26], // Reed Crossing
  141: [63,33], // Lily Narrows
  142: [53,33], // Thorn Ferry
  143: [65,40], // Mossback Lagoon
  144: [58,25], // The Green Teeth
  145: [51,23], // Fishbone Run
  146: [13,38], // The Hanging Garden
  147: [42,26], // Monkey Court
  148: [86,27], // The Sunken Causeway
  157: [82,24], // Twinjaw Falls
  149: [49,37], // Coiled Roots
  150: [61,27], // Flooded Idols
  151: [61,49], // Mangrove Maze
  152: [54,36], // Orchid Falls
  156: [57,28], // Monsoon Crossing
  153: [12,47], // The Crooked Banks
  154: [47,19], // Temple of Scales
  155: [59,26], // The River Coil
  26: [62,29], // Lantern Forest
  30: [59,25], // The Hollow Oak
  31: [74,22], // Wolfroot Den
  32: [69,36], // Bandit Lookout
  40: [67,44], // The Crown Relay
  41: [58,54], // The Windbreak
  42: [61,24], // The Root Vault
  43: [90,19], // Skyhook Run
  160: [61,30], // Birch Bells
  161: [57,35], // The Fox Trail
  162: [89,32], // Pine Needle Ridge
  163: [58,41], // The Watch Platforms
  164: [58,47], // The Timber Lift
  165: [51,55], // Old Crow Bridge
  172: [54,35], // Millrace Leap
  166: [87,30], // Mossy Crossings
  173: [57,16], // Cloudburst Creek
  167: [67,34], // The Night Watch
  168: [58,15], // Lightning Oak
  169: [62,22], // Ropewalk Ridge
  170: [74,49], // The Sentry Pines
  171: [29,21], // Grizzly Clearing
  27: [40,26], // Sunken Desert
  180: [30,20], // The Lost Caravan
  181: [29,22], // The Sand Clock
  240: [55,22], // The Whispering Sands
  182: [50,28], // Buried Cistern
  183: [48,26], // The Grain Vault
  184: [17,21], // The Hidden Well
  241: [50,17], // Scorpion Pass
  185: [58,22], // Under the Sphinx
  186: [58,27], // Palmwater
  187: [62,26], // Fallen Columns
  242: [63,22], // The Wind Steps
  189: [58,14], // Dune Passage
  190: [38,22], // The Scarab Key
  243: [36,32], // The Black Wells
  191: [54,26], // The Sand Engines
  192: [46,26], // The Hollow Obelisk
  244: [50,29], // The Hidden Oasis
  193: [49,15], // The Three Hoppers
  194: [82,26], // The Sunken Court
  195: [11,35], // The Dry Canal
  245: [52,26], // Tomb of the Twins
  196: [41,26], // The Last Offering
  197: [58,26], // Valley of Kings
  246: [54,26], // Temple of the Four Winds
  198: [49,26], // Tomb of the Sun
  28: [56,26], // Beach Island
  200: [32,32], // Timber Tide
  201: [43,29], // Claw Cay
  202: [54,44], // Raft Channel
  203: [47,35], // Powder Beach
  204: [37,41], // The Blue Cut
  205: [42,42], // Shark Reef
  206: [59,31], // Cannon Cove
  207: [26,26], // The Wrecking Bar
  208: [28,26], // The Gun Decks
  209: [37,25], // Dead Man’s Sandbar
  210: [73,32], // The Flotilla
  211: [52,30], // Saltwind Strait
  212: [47,33], // The Broken Wharf
  213: [46,37], // Sawtooth Sound
  214: [44,27], // Broadside Bay
  215: [37,38], // The Raiders’ Anchorage
  216: [58,39], // Crossfire Strait
  217: [66,41], // Devil’s Wake
  218: [62,29], // The Black Gale
  36: [59,22], // The Gatehouse
  37: [57,34], // The Shattered Armoury
  38: [60,34], // The Old Throne Room
  220: [77,37], // The Servants’ Stairs
  221: [66,24], // The Broken Gallery
  222: [45,21], // Guardroom Below
  223: [58,39], // The Coal Lift
  224: [51,32], // The Cloisters
  225: [53,36], // Foundry Gate
  236: [36,12], // The Furnace Stair
  226: [77,37], // The Cracked Chapel
  227: [44,16], // The Bell Tower
  228: [65,25], // The Armour Vault
  229: [67,24], // The Red Arcade
  230: [51,33], // The Watchtower
  231: [57,24], // The Iron Choir
  232: [28,36], // The Inner Ward
  233: [55,24], // The Black Library
  234: [45,22], // The Execution Hall
  235: [57,26], // The Wizard’s Stair
  29: [77,27], // The Hollow Keep
};
