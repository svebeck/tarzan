import {LIQUID_FRONT,noise} from './art.ts';
import {WIDTH,HEIGHT} from './generator.ts';
import {mountainGust,type MountainSettings} from './mountain-levels.ts';
import type {StoryChapter,StorySave} from './story.ts';

export function weatherKind(chapter:StoryChapter|null) {
  if(!chapter?.outdoors || chapter.environment==='castle') return;
  if(chapter.environment==='desert') return 'sandstorm';
  if(chapter.mountain!==undefined) return 'snow';
  return chapter.rain ? 'thunderstorm' : 'rain';
}

// Use the original ground and roofs so a dug tunnel stays sheltered.
export function weatherFloor(chapter:StoryChapter) {
  const {jungle,layout}=chapter.level;
  const floor=new Float32Array(WIDTH);
  if(chapter.forest) {
    // Let rain pass the high wooden platforms, but stop at the pools below.
    floor.set(chapter.forest.surface);
    for(let x=0;x<WIDTH;x++) {
      let y=HEIGHT;
      while(y>floor[x] && !layout.water[x+(y-1)*WIDTH]) y--;
      floor[x]=Math.max(floor[x],y-LIQUID_FRONT/7);
    }
  } else if(jungle && !layout.chutes) {
    let start=0;
    for(const [end,top] of jungle.ground) {
      floor.fill(top,start,end);
      start=end;
    }
    for(const [left,right,surface] of jungle.pools) floor.fill(surface-LIQUID_FRONT/7,left,right);
  } else {
    for(let x=0;x<WIDTH;x++) {
      let y=HEIGHT;
      while(y>0 && !layout.solid[x+(y-1)*WIDTH] && !layout.water[x+(y-1)*WIDTH]) y--;
      floor[x]=Math.max(y,(layout.waterline?.[x] ?? 0)-LIQUID_FRONT/7);
    }
    for(const ruin of chapter.level.desert?.ruins ?? []) {
      if(!ruin.enclosed) continue;
      for(let x=ruin.left;x<ruin.right;x++) floor[x]=Math.max(floor[x],ruin.y+ruin.height);
    }
  }
  return floor;
}

// One interval on the map clock. Pausing, dying and loading a checkpoint
// can't roll another weather change or restart one that has already cleared.
export function forecast(chapter:StoryChapter|null,save:StorySave|null) {
  const kind=weatherKind(chapter);
  if(kind==='thunderstorm') return ()=>1;
  if(!kind || !save) return ()=>0;
  save.weatherSeed ??= Math.random();
  const seed=save.weatherSeed*65536;
  const sample=(n:number)=>noise(seed,save.chapter*3+n);
  const roll=sample(0);
  if(roll>=.2) return ()=>0;

  // Snow is already falling on mountain maps. Half the fronts lighten it.
  const direction=kind==='snow' && roll<.1 ? -1 : 1;
  const start=10+sample(1)*22;
  const end=start+18+sample(2)*20;
  return (elapsedMs:number)=>{
    const seconds=elapsedMs/1000;
    const t=Math.max(0,Math.min(1,(seconds-start)/4,(end-seconds)/4));
    return t===0 ? 0 : direction*t*t*(3-2*t);
  };
}

// The forecast follows saved map time. Gusts advance with the simulation so
// particle displacement and player movement always follow the same wind.
export class Weather {
  readonly kind:ReturnType<typeof weatherKind>;
  readonly floor?:Float32Array;
  private readonly flood?:StoryChapter['level']['flood'];
  private readonly banks?:Uint8Array;
  private readonly at:(ms:number)=>number;
  intensity=0;
  wind=0;
  drift=0;

  constructor(chapter:StoryChapter|null=null,save:StorySave|null=null) {
    this.kind=weatherKind(chapter);
    this.at=forecast(chapter,save);
    if(chapter?.level.flood?.kind==='water') {
      this.flood=chapter.level.flood;
      this.banks=chapter.forest?.surface;
    }
    if(chapter && this.kind && this.kind!=='snow') this.floor=weatherFloor(chapter);
    this.sync(save?.elapsedMs ?? 0);
  }

  sync(elapsedMs:number) {
    this.intensity=this.at(elapsedMs);
  }

  step(time:number,dt:number,mountain?:MountainSettings) {
    if(this.floor && this.banks && this.flood) {
      const surface=this.flood.surface-LIQUID_FRONT/7;
      for(let x=0;x<WIDTH;x++)this.floor[x]=Math.max(surface,this.banks[x]);
    }
    if(mountain) {
      this.wind=mountainGust(time,mountain.wind,mountain.phase)*(1+.3*this.intensity);
    } else if(this.intensity) {
      const strength=this.kind==='sandstorm' ? 18 : this.kind==='thunderstorm' ? 14 : 9;
      // A light breeze between peaks keeps dust moving and telegraphs the reversal.
      const breeze=Math.sin((time-.4)*Math.PI/8.5);
      this.wind=this.intensity*strength*(.18*breeze+.82*mountainGust(time,1,0));
    } else this.wind=0;
    this.drift+=this.wind*dt;
  }
}
