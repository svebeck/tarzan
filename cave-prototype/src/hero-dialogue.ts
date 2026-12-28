import type { Character } from './emberdeep.ts';
import type { Game } from './game.ts';
import { forestSpin } from './forest-canopy.ts';
import { depth } from './world-depth.ts';
import { AMBUSH_CHAPTER, FIRST_MOUNTAIN_CHAPTER, LAST_CHAPTER } from './story.ts';
import { ENTRY, THRONE } from './upper-castle.ts';

// The miner knows the pits and misses home. The climber reads the trail.
// The inventor built the family's gadgets and can't leave a puzzle alone.
const lines={
  crown:{
    hearthkeeper:"That's the sound we heard at home.",
    wayfarer:"There's another hollow below us.",
    tinkerer:"Three knocks. Inside that shell!"
  },
  oldMine:{
    hearthkeeper:"Dad left his shovel by that tree.",
    wayfarer:"Fresh tracks. Right past that shovel.",
    tinkerer:"I know that bent shovel!"
  },
  fork:{
    hearthkeeper:"I could roll through those roots now.",
    wayfarer:"A low trail east, under the roots.",
    tinkerer:"That gap's just my size. Rolled up."
  },
  highTrail:{
    hearthkeeper:"Bear tracks east. Salt air from the west.",
    wayfarer:"East for the den. West for the coast.",
    tinkerer:"I could spin up that beach ledge now."
  },
  cove:{
    hearthkeeper:"Heavy boots. I'll walk under the tide.",
    wayfarer:"A trail under the waves. Boots on.",
    tinkerer:"Let's put some weight on those boots."
  },
  glowcaps:{
    hearthkeeper:"Someone tended these caps. A camp!",
    wayfarer:"Glowcaps all the way down to the fire.",
    tinkerer:"Living lamps. No fuel needed."
  },
  morning:{
    hearthkeeper:"No mine shift. Just us three.",
    wayfarer:"Best view on any trail.",
    tinkerer:"That toy cart needs a bell."
  },
  taken:{
    hearthkeeper:"They took my tools too. I'll dig you out by hand!",
    wayfarer:"They took my pack. I can still track them. Hold on!",
    tinkerer:"They took my whole kit! Hold on, you two. I'm coming."
  },
  cave:{
    hearthkeeper:"I worked this seam! They went through the clay.",
    wayfarer:"Little footprints in the clay. I'm close.",
    tinkerer:"That portal went underground? I owe the kid a copper."
  },
  glimpse:{
    hearthkeeper:"I'm right here, little one!",
    wayfarer:"I saw you! Keep leaving me signs.",
    tinkerer:"That's my little apprentice! Wait!"
  },
  bridge:{
    hearthkeeper:"Solid rock! That's a bridge I can trust.",
    wayfarer:"A fresh path across the lava. Light feet now.",
    tinkerer:"Water, lava... instant bridge. Handy!"
  },
  quarryKey:{
    hearthkeeper:"A key up there! My little one would've spotted it first.",
    wayfarer:"A key on that ledge. Too high from here.",
    tinkerer:"A brass key! And I left my long tongs at home."
  },
  quarryBraces:{
    hearthkeeper:"Hear that creak? Those striped braces are under strain.",
    wayfarer:"Those striped braces... could that block span the gap?",
    tinkerer:"Hmm. What drops if I knock those braces loose?"
  },
  pursuit:{
    hearthkeeper:"Laugh while you can. I'm gaining on you.",
    wayfarer:"Three trolls and a wizard. Hard trail to lose.",
    tinkerer:"Same laugh. Same portal. He's getting predictable."
  },
  spell:{
    hearthkeeper:"One tap and my tools are gone! Bare hands it is.",
    wayfarer:"That spell emptied my pack. Time to travel light.",
    tinkerer:"My gear's gone! How'd he get the spare screws?"
  },
  plate:{
    hearthkeeper:"That crate's doing the heavy lifting now.",
    wayfarer:"Gate's up. The crate stays here.",
    tinkerer:"A pressure plate! The crate was the key."
  },
  snow:{
    hearthkeeper:"Blasted ice! All my gear went over the edge.",
    wayfarer:"One slip. My whole pack went down the mountain.",
    tinkerer:"My tools! Next time I'm fitting ice spikes."
  },
  tossed:{
    hearthkeeper:"Oof. I'll fight him from the next pillar.",
    wayfarer:"Too close. I'll keep a gap and throw snow.",
    tinkerer:"Long arms. Longer grappling hook. Round two!"
  },
  snagged:{
    hearthkeeper:"Those vines tore off my pack! Hold tight, little one.",
    wayfarer:"Lost my pack to the canopy. Time to swing.",
    tinkerer:"My jet pack! Those vines pulled the bolts clean out."
  },
  swamp:{
    hearthkeeper:"Snow in my boots and now a swamp? Pass me a vine.",
    wayfarer:"That log blinked. I'll take the vines.",
    tinkerer:"A swamp full of teeth! Let's test that vine."
  },
  forest:{
    hearthkeeper:"My little one calls these lantern trees.",
    wayfarer:"Lantern woods. I know this trail by moonlight.",
    tinkerer:"Trees that light themselves! The kid would love this."
  },
  desert:{
    hearthkeeper:"Hotter than the forge. Did that cactus just move?",
    wayfarer:"Wind's erased the tracks. I'll follow the ruins.",
    tinkerer:"A cactus with fists? Who built that?"
  },
  island:{
    hearthkeeper:"We promised the kid a beach trip. Without pirates.",
    wayfarer:"Pirates on the piers. Fins in the surf. Lovely.",
    tinkerer:"Those cannons look loaded. I'll jump on the boom."
  },
  castle:{
    hearthkeeper:"The gate took my tools! That mortar looks loose.",
    wayfarer:"My pack's empty. A crack in the wall is a way in.",
    tinkerer:"The gate stripped my gear. Shoddy brickwork, though."
  },
  court:{
    hearthkeeper:"They took them below! I need that stair key.",
    wayfarer:"No bottom to that shaft. I'll find the stair key.",
    tinkerer:"Lift's gone. Stairs locked. Who keeps a key upstairs?"
  },
  stolen:{
    hearthkeeper:"There's my {item}, tangled up in that web!",
    wayfarer:"The spider took my {item}. Follow the silk.",
    tinkerer:"My best {item}! I'll have to peel off the silk."
  },
  jar:{
    hearthkeeper:"Our cottage. All three of us.",
    wayfarer:"That's my little scout's trail mark.",
    tinkerer:"Still draws the chimney crooked. Just like I built it."
  },
  chart:{
    hearthkeeper:"Two prisoners, bound for the keep. I'm coming!",
    wayfarer:"Their ship made for the castle.",
    tinkerer:"Ha! I'd know that moustache anywhere."
  },
  pipes:{
    hearthkeeper:"I hear you both. Stand back from the door.",
    wayfarer:"Two knocks. They're just below me!",
    tinkerer:"Clever kid. The pipes carry sound for miles."
  },
  rescue:{
    hearthkeeper:"Come on, you two. Let's get the fire going.",
    wayfarer:"Stay close. One last trail home.",
    tinkerer:"Everyone in one piece? Good. Let's go home."
  },
  home:{
    hearthkeeper:"Home. Now where did we leave that washing?",
    wayfarer:"Best part of any trail. The walk to our door.",
    tinkerer:"Tomorrow I'm building a troll alarm."
  }
} satisfies Record<string,Record<Character,string>>;

type Cue=keyof typeof lines;
// Story save IDs stay stable when a new map is inserted before a world.
const entrances:Partial<Record<number,Cue>>={
  0:'taken',1:'cave',[AMBUSH_CHAPTER]:'spell',[FIRST_MOUNTAIN_CHAPTER]:'snow',
  25:'swamp',26:'forest',27:'desert',28:'island',[ENTRY.id]:'castle',
  [THRONE.id]:'court',[LAST_CHAPTER]:'home'
};

export class HeroDialogue {
  character:Character='wayfarer';
  private spoken=new Set<Cue>();
  private cue?:Cue;
  private item='';
  private remaining=0;

  enter(chapter:number,firstVisit:boolean) {
    this.spoken.clear();
    this.dismiss();
    const cue=entrances[chapter];
    if(firstVisit && cue) this.say(cue);
  }

  say(cue:Cue,item='') {
    if(this.spoken.has(cue)) return false;
    this.spoken.add(cue);
    this.cue=cue;
    this.item=item.toLowerCase();
    this.remaining=Math.max(2.8,1.1+this.text.length*.062);
    return true;
  }

  observeQuarry(player:{x:number;y:number},ladder:{x:number;bottom:number},keyInView:boolean,searching:boolean) {
    if(!searching) {
      if(this.cue==='quarryKey' || this.cue==='quarryBraces') this.dismiss();
      return;
    }
    if(this.cue || this.spoken.has('quarryBraces')) return;
    // Only the detour under the shelf sets up the second thought. Give the
    // first line time to finish even if the player immediately doubles back.
    if(!this.spoken.has('quarryKey')) {
      if(keyInView && player.y<ladder.bottom+3.9) this.say('quarryKey');
    } else if(player.x<ladder.x+1.25 && player.y<ladder.bottom+10.9) this.say('quarryBraces');
  }

  get morning() { return lines.morning[this.character]; }

  observeExpedition(game:Game,{x,y}:{x:number;y:number}) {
    const e=game.expedition;
    if(!e || game.dead || game.activeBoss) { this.dismiss();return; }
    if(this.cue || !game.grounded || game.rolling || game.climbing)return;
    const gear=game.owned;
    const height=y-depth;
    if(x>139 && x<145 && height>98 && height<101 && !gear.has('shovel'))this.say('oldMine');
    else if(x>138 && x<149 && height>98 && height<102 && gear.has('roll') && !gear.has('spin'))this.say('fork');
    else if(Math.abs(x-forestSpin.x)<4 && Math.abs(height-forestSpin.y)<2 &&
      gear.has('spin') && !e.won.has('bear') && !e.won.has('captain'))this.say('highTrail');
    else if(x>38 && x<45 && height>94 && gear.has('gravityBoots') && !e.won.has('captain'))this.say('cove');
    else if(Math.hypot(x-530,y-27)<2)this.say('glowcaps');
  }

  get text() {
    return this.cue ? lines[this.cue][this.character].replace('{item}',this.item) : '';
  }

  dismiss() { this.cue=undefined; }

  tick(dt:number) {
    if(!this.cue) return;
    this.remaining-=dt;
    if(this.remaining<=0) this.dismiss();
  }
}
