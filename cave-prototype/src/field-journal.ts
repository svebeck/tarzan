import type {Game} from './game.ts';
import {arenas,type Point} from './exploration.ts';
import {portals,relicClues,safeLanding,socketFor,type Passage} from './relic-portals.ts';
import {seals} from './royal-seals.ts';
import {center,floor,tombRunes,type RuneId} from './tomb.ts';
import {isUpgrade,upgrades} from './upgrades.ts';
import {palette} from './pixel-palette.ts';

type Lead={text:string;focus?:Point};
type Entry={
  label:string;color:string;earned:boolean;fitted:boolean;unclaimed?:string;
  icon?:typeof seals[number]|typeof tombRunes[number]|Passage['relic'];
  leads:Lead[];
};
export type Page={title:string;summary:string;entries:Entry[]};

// Only point to places the player has actually mapped. A clue alone must
// never reveal a hidden chamber, visit a portal or change the player's pins.
export function surveyed(game:Game,x:number,y:number){
  return !!game.expedition!.chart[Math.floor(x)+game.cave.width*Math.floor(y)];
}
export function knownArch(game:Game,{from}:Passage){
  return game.expedition!.discovered.has(from.id) || surveyed(game,from.x,from.y+1);
}
export function archState(game:Game,gate:Passage){
  const e=game.expedition!,{from,to,relic}=gate;
  const hidden=e.unknownReturn(gate) || (from.returnOnly && !e.discovered.has(to.id));
  const status=(label:string,clue:string)=>({hidden,label,clue});
  if(!e.installed.has(relic.id)){
    if(from.returnOnly)return status('Unpowered','Power this arch from the other side.');
    if(!e.relics.has(relic.id))return status('Needs '+relic.label,'Find the '+relic.label+' '+relicClues[relic.id]+'.');
    return status('Ready','Install the '+relic.label+' in this arch.');
  }
  if(!e.discovered.has(from.id))return status('Unvisited','Step into this arch to register it.');
  if(!e.linked(gate))return status('Powered','Visit the arch in '+to.name+'.');
  if(!safeLanding(game,to))return status('Blocked','The far landing is blocked.');
  if(hidden)return status('Powered','Step through to discover the return passage.');
  return status('Linked','Linked to '+to.name+'. Select again to see the other end.');
}

function runeClue(game:Game,id:RuneId){
  const e=game.expedition!;
  switch(id){
    case 'tideRune':return e.relics.has('tank') ? 'Dive below the flooded cathedral. Breathe under the dome.' :
      'The Orchid Viper guards an air tank for the flooded dive.';
    case 'emberRune':return e.relics.has('thermo') ? 'Dive west under the basalt. Cool off on the islands.' :
      'Find the Thermo Suit at the foot of the caldera’s east ladder.';
    case 'frostRune':return game.owned.has('jet') ? 'Fly up the ice shelves. Land between flights to refuel.' :
      'Recover the jet pack at the summit to climb the ice shelves.';
  }
}

const artifacts=new Set(portals.map(gate=>gate.relic.id));
function portalPage(game:Game):Page{
  const e=game.expedition!,entries:Entry[]=[];
  // Both directions use the same artifact. A return-only arch cannot
  // identify the far socket until that side has been found.
  for(const id of artifacts){
    const known=portals.filter(p=>p.relic.id===id && knownArch(game,p));
    const earned=e.relics.has(id),fitted=e.installed.has(id);
    if(!known.length && !earned)continue;
    const {from:socket,relic,color}=socketFor(id)!;
    const leads:Lead[]=known.map(p=>{
      const {from}=p;
      return {text:from.name+' · '+archState(game,p).clue,focus:{x:from.x,y:from.y+1}};
    });
    if(!leads.length)leads.push({text:relic.label+' · Look for its socket in '+socket.name+'.'});
    const concealed=!earned && known.every(p=>p.from.returnOnly);
    const word=relic.label.split(' ').at(-1)!;
    entries.push({label:concealed?'Return':word[0].toUpperCase()+word.slice(1),
      icon:concealed?undefined:relic,color,earned,fitted,leads});
  }
  return {title:'Portals '+entries.filter(entry=>entry.fitted).length+'/'+artifacts.size,entries,
    summary:entries.length ? 'Select an artifact to locate its arch.' : 'Find an arch or a matching artifact to record a route.'};
}

function objective(game:Game){
  const e=game.expedition!;
  if(e.relics.has('crown'))return 'The crown is yours. Explore the remaining passages.';
  if(e.won.has('demon'))return 'Claim the crown in the ashes.';
  if(e.won.has('king'))return 'Follow the demon through the shattered floor.';
  if(game.keyDoor?.unlocked)return 'Enter the Royal Vault.';
  if(e.sealCount<seals.length)return 'Select a region for a guardian clue.';
  if(!e.tomb.opened)return 'Find the three runes for the Old King’s Tomb.';
  if(game.hasKey)return 'Bring the key and seals to the Royal Vault.';
  return e.won.has('wizard') ? 'Pick up the key in the Locksmith’s gallery.' : 'Defeat the Royal Locksmith for the vault key.';
}

function sealPage(game:Game):Page{
  const e=game.expedition!,door=game.keyDoor;
  const vault=door && e.vaultSeen ? {x:door.x,y:door.y+1} : undefined;
  const entries:Entry[]=seals.map(s=>{
    const a=arenas.find(a=>a.id===s.id)!;
    const earned=e.won.has(s.id),fitted=e.socketed.has(s.id);
    let unclaimed:string|undefined;
    const reward=a.reward;
    if(earned && reward && reward!=='key' && reward!=='crown'){
      if(reward==='tank' || reward==='bearskin'){
        if(!e.relics.has(reward))unclaimed=reward==='tank' ? 'Air tank' : 'Bearskin Armour';
      }else if(isUpgrade(reward) && !game.owned.has(reward))unclaimed=upgrades[reward].name;
    }
    const chest=!e.looted.has(a.id);
    const lead=!earned ? {text:s.route,focus:surveyed(game,a.x,a.y+1)?{x:a.x,y:a.y+1}:undefined} :
      unclaimed ? {text:unclaimed+' left behind · '+(chest?'Open the guardian chest.':'Return to the guardian’s arena.'),focus:{x:a.x+(chest?2:0),y:a.y+.8}} :
      {text:s.name+' seal · '+(fitted?'Installed in the Royal Vault':'Collected for the Royal Vault'),focus:vault};
    return {label:s.region,icon:s,color:palette[s.ink],earned,fitted,unclaimed,leads:[lead]};
  });
  const missed=entries.find(x=>x.unclaimed);
  const summary=missed ? missed.unclaimed+' left behind · Select '+missed.label+' to locate it.' : objective(game);
  return {title:'Seals '+e.sealCount+'/'+seals.length,entries,summary};
}

export function fieldJournal(game:Game){
  const e=game.expedition!,guardians=sealPage(game);
  const tombKnown=surveyed(game,center,floor) || e.tomb.fitted.size>0;
  const count=tombRunes.filter(r=>e.relics.has(r.id)).length;
  const runes:Page={title:'Runes '+count+'/'+tombRunes.length,
    summary:e.tomb.opened ? 'Old King’s Tomb · The stairway is open.' : count===tombRunes.length ? 'Stand on the stone floor west of the crypt fire.' :
      'Old King’s Tomb · Choose a rune for a clue.',entries:tombRunes.map(r=>{
      const earned=e.relics.has(r.id),fitted=e.tomb.fitted.has(r.id);
      const focus=earned ? (tombKnown?{x:center,y:floor}:undefined) :
        surveyed(game,r.x,r.y)?{x:r.x,y:r.y}:undefined;
      const text=earned ? r.name+' rune · '+(fitted?'Fitted in the Old King’s Tomb.':'Bring it west of the crypt fire.') :
        r.region+' · '+runeClue(game,r.id);
      return {label:r.name,icon:r,color:r.color,earned,fitted,leads:[{text,focus}]};
    })};
  const hunt=!e.tomb.opened && (e.sealCount===seals.length || tombKnown || count>0);
  return {pages:[guardians,runes,portalPage(game)],initial:hunt && !guardians.entries.some(x=>x.unclaimed)?1:0};
}
