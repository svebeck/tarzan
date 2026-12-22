import type {EmberScene} from './story.ts';
import {locationAt,surfaceRegion} from './open-world.ts';

export type Theme=EmberScene|'flooded'|'molten';
export type Score=Exclude<Theme,'cave'>; // The original cave recording plays unaltered.

export function expeditionTheme(surface:Uint8Array,x:number,y:number):Theme{
  switch(locationAt(surface,x,y)){
    case 'Castle gate':case 'Castle stairs':case 'Royal chambers':case 'Battlements':
    case 'Throne room':case 'Castle dungeons':case 'Royal vault':case 'Royal Catacombs':
    case 'Royal haulway':case 'Wizard’s gallery':case 'Bell shaft':return 'castle';
    case 'Drowned City':case 'Sunken Aqueduct':case 'Drowned Chapel':case 'Coral Grotto':
    case 'Jade Aqueduct':case 'Sunken vault':return 'flooded';
    case 'Molten Abyss':case 'Ember Vein':case 'Cinder Reef':case 'Royal foundry':return 'molten';
    case 'Glacier Run':case 'Mirror lake':case 'Silver pass':return 'snow';
    case 'Tomb of the Sun':case 'Sand vault':case 'Sun causeway':return 'desert';
    case 'Smuggler’s cove':return 'island';
    case 'Root spring':return 'swamp';
    default:return y>=surface[Math.floor(x)]-3 ? surfaceRegion(x).sky : 'cave';
  }
}
type Voice='pipe'|'strings'|'bell'|'harp'|'reed'|'wood'|'steel'|'bass'|'organ';
export type Instrument=Voice|'kick'|'rim'|'sand';
export type Note={beat:number;length:number;pitch:number;voice:Instrument;level:number;pan:number};
type Song={
  bpm:number;root:number;scale:number[];lead:Voice;pluck:Voice;bed:Voice;
  chords:string;melody:string[];arp:string;bass:string;drums:string;swing:number;
};
const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],dorian=[0,2,3,5,7,9,10];

// Each character is an eighth note. Melody and harmony use scale degrees.
// A dash sustains a note. Dots leave space for the answering instrument.
export const scores:Record<Score,Song>={
  // Hearthlight
  start:{bpm:88,root:60,scale:major,lead:'pipe',pluck:'harp',bed:'strings',
    chords:'1645154164352645',swing:.08,arp:'1.235.32',bass:'1...3...',drums:'k...r...',
    melody:[
      '3--5.653','1---..32','4-6-5-4-','2---.123','5--3.231','7-5-2---','4--3.2-3','1-----..',
      '6-8--6.5','4--6.543','5-7-9---','7---.532','4-6-9--8','6--5.3--','4--3.212','5---....']},
  // High Country
  snow:{bpm:76,root:62,scale:[0,2,4,6,7,9,11],lead:'bell',pluck:'harp',bed:'strings',
    chords:'1265156263526125',swing:0,arp:'1..32..5',bass:'1.......',drums:'........',
    melody:[
      '..5-8--7','9----...','8--5..3-','2---....','3-5-.8--','7----.5-','6-8--3..','4---....',
      '6--3.5--','7--9....','5-7-9-7-','6----.4-','8--6.3--','5---..32','4-6-9---','7---....']},
  // Canopy Walk, in 6/8
  forest:{bpm:112,root:62,scale:dorian,lead:'pipe',pluck:'wood',bed:'strings',
    chords:'1471345217437415',swing:0,arp:'1.232.',bass:'1..3..',drums:'k.sr.s',
    melody:[
      '3-25-3','4-56--','7-65-4','3--1..','5-78-7','6--4-3','5-27-5','6--...',
      '8-35-8','7--5-4','6-89-6','5--..3','4-25-4','6--4..','3-25-3','2--...']},
  // Mangrove Nocturne
  swamp:{bpm:104,root:57,scale:dorian,lead:'wood',pluck:'harp',bed:'reed',
    chords:'1147175413471175',swing:.12,arp:'..3..21.',bass:'1..3..1.',drums:'k.sr.ksr',
    melody:[
      '1.35..8.','..53.2..','4..6.86.','7.4...2.','..8.5.3.','7..4.2..','5.2..7..','6..4....',
      '3.5..83.','..7.5..7','9..6..4.','7...4.2.','3..5.88.','..53.1..','2.4..7..','5....2..']},
  // Sunken Sandstone
  desert:{bpm:94,root:62,scale:[0,1,4,5,7,8,10],lead:'reed',pluck:'harp',bed:'strings',
    chords:'1214172112454211',swing:.035,arp:'1..312.3',bass:'1...1..3',drums:'k..sr.sk',
    melody:[
      '5---4343','2--4.2--','1---..35','6-54.2--','3-5-8---','7---.4-2','4-2--12-','1-----..',
      '..3-5-8-','9--8.64-','6-8-.654','5---..35','6-54.6-4','2--4.2--','3-21.3--','1---....']},
  // Outriggers
  island:{bpm:108,root:60,scale:major,lead:'steel',pluck:'wood',bed:'pipe',
    chords:'1451645214652415',swing:.06,arp:'.23..23.',bass:'1..3.1..',drums:'k.s.r.sk',
    melody:[
      '5.3..5.8','.6-4..64','5.2..7.5','3---..23','6..8.53.','4.6-.84.','7..5.2.5','6---....',
      '8.5..3.5','6..4.6.8','..83.6-5','7---..52','4..6.9.8','6.4..2.4','5..3.1.3','2---....']},
  // The Usurper
  castle:{bpm:96,root:57,scale:[0,2,3,5,7,8,11],lead:'organ',pluck:'harp',bed:'strings',
    chords:'1645132516456455',swing:0,arp:'13231323',bass:'1...3...',drums:'k...r.k.',
    melody:[
      '8---7-5-','6--5.3--','4--6.8--','7-5-2---','3-5-8--7','5---3---','4--3.2--','7---....',
      '3-5-8-9-','8---6---','4-6-8--6','7---5-7-','8--6.3--','4---2-4-','5-7-9-7-','5---....']},
  // Submerged bells
  flooded:{bpm:66,root:60,scale:dorian,lead:'bell',pluck:'steel',bed:'strings',
    chords:'1374157217416325',swing:.05,arp:'..2..3..',bass:'1.......',drums:'........',
    melody:[
      '5---.3..','..7--5..','4-2-----','....6-4-','3---.1..','2-5-----','..4--2..','6---....',
      '8----.5-','7---.4--','..6-8---','5---....','6--8.9--','7--5....','4-2-----','5---....']},
  // The Bellows
  molten:{bpm:116,root:55,scale:minor,lead:'reed',pluck:'bell',bed:'organ',
    chords:'1164145711634655',swing:0,arp:'1.3.21..',bass:'1.11..3.',drums:'k..kr.sk',
    melody:[
      '1--.3-5-','..8--5..','6--.8-6-','4---....','5-3-1--3','4--.6-4-','5---.2-5','7---....',
      '8-5-.38-','5--.3-1-','6--.8-6-','7---5---','4--.6-8-','6--.3-6-','5-2-5--7','5---....']},
};

export function barSeconds(song:Song){return song.arp.length*30/song.bpm;}

// Statement, answer, instrumental break, reprise. Change the orchestration
// across the loop so a long stay in a region has quiet stretches too.
export function scoreBar(song:Song,bar:number){
  const section=Math.floor(bar/8)%4;
  const index=(section===1 || section===2 ? 8 : 0)+bar%8;
  const degree=Number(song.chords[index]);
  const steps=song.arp.length,notes:Note[]=[];
  function note(voice:Instrument,d:number,octave:number,i:number,n:number,level:number,pan=0){
    const pitch=song.root+octave*12+Math.floor((d-1)/7)*12+song.scale[(d-1)%7];
    notes.push({voice,pitch,beat:(i+(i%2)*song.swing)/2,length:n/2,level,pan});
  }
  const part=(s:string,play:(d:number,i:number,n:number)=>void)=>{
    for(let i=0;i<steps;i++)if(Number(s[i])){
      let n=1;
      while(s[i+n]==='-')n++;
      play(Number(s[i]),i,n);
    }
  };
  part(song.bass,(d,i)=>{
    const gap=song.bass.slice(i+1).search(/[1-9]/);
    const length=gap<0 ? steps-i : gap+1;
    note('bass',degree+(d-1)*2,degree>4 ? -2 : -1,i,length*.85,i===0 ? .52 : .32);
  });
  if(section!==2 || bar%2===0){
    for(const [j,d] of [degree,degree+2,degree+4].entries())
      note(song.bed,d,d>5 ? -1 : 0,0,steps+.3,.17,(j-1)*.52);
  }
  part(song.arp,(d,i)=>{
    if(section===0 && bar%2===0 && i%2)return;
    note(song.pluck,degree+(d-1)*2,degree>4 ? -1 : 0,i,1.8,section===2 ? .5 : .31,i%2 ? -.38 : .34);
  });
  part(song.melody[index],(d,i,n)=>{
    if(section===2 && bar%2===0)return;
    note(section===2 ? song.pluck : song.lead,d,0,i,n*.94,.75,.07);
    if(song.lead==='bell' && section!==2)note('bell',d,1,i,n,.29,-.25);
    if(section===3 && n>1)note('harp',d,1,i,n,.2,-.3);
  });
  if(section!==2 || bar%2)for(let i=0;i<steps;i++){
    const drum=song.drums[i];
    if(drum!=='.')note(drum==='k' ? 'kick' : drum==='r' ? 'rim' : 'sand',1,0,i,.8,drum==='k' ? .52 : .28);
    if(section===1 && i%2 && i<steps-1)note('sand',1,0,i,.5,.15,.4);
  }
  return notes;
}
