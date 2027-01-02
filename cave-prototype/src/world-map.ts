import {bonusById} from './bonus-levels.ts';
import {levelBest,rateLevel,starTimes,type LevelRecord} from './story-rating.ts';
import {starStrip} from './star-art.ts';
import { availableStops, canVisitRegion, chapterAction, hasZoneMap, regionIndex, regions, selectedChapter, zoneChapters, zoneBonus } from './atlas.ts';
import { atlasWeather } from './atlas-weather.ts';
import { atlasPaths } from './atlas-paths.ts';
import { zoneMap } from './atlas-routes.ts';
import { formatMapTime, storyChapterName, storyLevelNumber, type StorySave } from './story.ts';
import { Pad } from './controller.ts';
import { lanternPixels } from './emberdeep.ts';
import { pixels } from './pixel-sheet.ts';

const pennantPixels=[
  '.kkk..........',
  'kywgk.........',
  '.kgkkkkkkkkkkk',
  '.kykLLLLllllk.',
  '.kgklaaWaaak..',
  '.kgkaaWWWak...',
  '.kgkaTTWaTak..',
  '.kgkTTTTTTTTk.',
  '.kgkkkkkkkkkkk',
  '.kgk..........',
  '.kck..........',
  '.kck..........',
  '.kBk..........',
  'kkkkk.........',
];

export function worldMap(preview:boolean,launch:(id:number)=>void,onClose:()=>void,sound:()=>void) {
  const panel=document.querySelector<HTMLDialogElement>('#atlas')!;
  const title=panel.querySelector('h2')!;
  const viewport=panel.querySelector<HTMLElement>('.atlas-viewport')!;
  const worldArt=viewport.querySelector<HTMLImageElement>('.atlas-world')!;
  const zoneArt=viewport.querySelector<HTMLImageElement>('.atlas-zone')!;
  const status=panel.querySelector<HTMLElement>('.atlas-status')!;
  const stops=panel.querySelector<HTMLElement>('.atlas-stops')!;
  const hero=panel.querySelector<HTMLElement>('.atlas-traveller')!;
  const caption=panel.querySelector('small')!;
  const label=panel.querySelector('strong')!;
  const rating=document.createElement('span');
  rating.className='atlas-rating';
  label.after(rating);
  const go=panel.querySelector<HTMLButtonElement>('#atlas-go')!;
  const prev=panel.querySelector<HTMLButtonElement>('#atlas-prev')!;
  const next=panel.querySelector<HTMLButtonElement>('#atlas-next')!;
  const weather=atlasWeather(panel.querySelector('canvas')!);
  const paths=atlasPaths(viewport.querySelector<HTMLElement>('.atlas-land')!,hero,center,occupy);
  let region=0,level=0,detail=false;
  let currentChapter=0;
  let travel:{lastFrame?:number;elapsed:number;arrived?:number}|undefined;
  let choices:number[]=[];
  const lastLevel=new Map<number,number>();
  let save:StorySave|null=null;
  let result:(LevelRecord & {id:number})|undefined;
  const chapters=()=>zoneChapters(region,save,preview);
  const id=()=>chapters()[level];
  const index=()=>detail ? level : region;

  // Load region art on demand and ignore stale decodes when backing out.
  let artRequest=0;
  async function showArt() {
    const request=++artRequest;
    const art=detail ? zoneArt : worldArt;
    if(detail && zoneArt.src!==zoneMap(region).art)zoneArt.src=zoneMap(region).art;
    worldArt.hidden=detail;
    zoneArt.hidden=!detail;
    viewport.setAttribute('aria-busy','true');
    status.hidden=false;
    status.textContent='Loading map…';
    let ready=false;
    for(let attempt=0;attempt<2 && !ready;attempt++) {
      if(attempt) art.src=art.src;
      ready=await art.decode().then(()=>true,()=>false);
      if(request!==artRequest) return;
    }
    art.hidden=!ready;
    status.hidden=ready;
    if(!ready) status.textContent='Map art unavailable. Routes still work.';
    viewport.removeAttribute('aria-busy');
  }

  function occupy(index:number) {
    stops.querySelector('.occupied')?.classList.remove('occupied');
    stops.children[index]?.classList.add('occupied');
  }
  function center() {
    if(!panel.open || viewport.scrollWidth<=viewport.clientWidth) return;
    viewport.scrollLeft=viewport.scrollWidth*parseFloat(hero.style.left)/100-viewport.clientWidth/2;
  }
  new ResizeObserver(center).observe(viewport);

  function select(i:number,reset=false,fromRegion?:number) {
    if(detail) level=i;
    else if(region!==i) {
      lastLevel.set(region,level);
      region=i;
      level=lastLevel.get(i) ?? chapters().indexOf(selectedChapter(i,save));
    }
    const current=regions[region];
    const chapter=id();
    paths.select(detail ? region : undefined,index(),save,preview,reset,fromRegion);
    for(const [j,stop] of Array.from(stops.children).entries()) {
      stop.setAttribute('aria-pressed',String(j===index()));
    }
    const best=levelBest(save,chapter);
    const bonus=bonusById(chapter);
    const count=current.chapters.filter(c=>(save?.mapTimes[c] ?? save?.sideTimes?.[c])!==undefined).length;
    const showChapter=detail || !hasZoneMap(chapter);
    const action=showChapter ? chapterAction(save,chapter,preview) : 'Explore';
    go.disabled=action==='Unreached';
    go.querySelector('span')!.textContent=action;
    caption.textContent=showChapter ? (bonus ? 'Bonus → Level '+storyLevelNumber(bonus.exit) : 'Level '+storyLevelNumber(chapter)) :
      preview ? 'Preview   •   '+current.chapters.length+' levels' : count+' / '+current.chapters.length+' cleared';
    label.textContent=showChapter ? storyChapterName(chapter) : current.name;
    rating.replaceChildren();
    if(!showChapter && !preview && count){
      const earned=chapters().reduce((n,id)=>n+(levelBest(save,id)?.stars ?? 0),0);
      caption.append(' · '+earned+' ★');
    }else if(showChapter && action!=='Unreached'){
      const {two,three}=starTimes(chapter);
      if(best){
        const replay=result?.id===chapter ? result : undefined;
        const matched=replay && replay.ms===best.ms && replay.score===best.score;
        rating.append(starStrip(best.stars),'Best '+formatMapTime(best.ms)+' · '+best.score+' pts');
        if(replay && !matched){
          const run=document.createElement('span');
          run.append(starStrip(rateLevel(chapter,replay.ms).stars),'Replay '+formatMapTime(replay.ms)+' · '+replay.score+' pts');
          rating.append(run);
        }else if(best.stars<3){
          caption.append(' · '+(best.stars===1 ? '★★ '+formatMapTime(two) : '★★★ '+formatMapTime(three)));
        }
      }else rating.append('★★ '+formatMapTime(two)+'   ★★★ '+formatMapTime(three));
    }
  }

  function draw(fromRegion?:number) {
    travel=fromRegion!==undefined && !detail && hasZoneMap(id()) ? {elapsed:0} : undefined;
    panel.classList.toggle('travelling',!!travel);
    stops.inert=!!travel;
    title.textContent=detail ? regions[region].name : 'World map';
    panel.classList.toggle('zone',detail);
    void showArt();
    stops.replaceChildren();
    choices=availableStops(save,detail ? region : undefined,preview);
    prev.disabled=next.disabled=choices.length<2;
    const branch=detail && zoneBonus(region,save,preview);
    const points=detail ? [...zoneMap(region).trail.stops,...(branch ? [branch.stop] : [])] : regions;
    points.forEach((point,i)=>{
      const button=document.createElement('button');
      const chapter=chapters()[i];
      const name=detail ? storyChapterName(chapter) : regions[i].name;
      const done=detail ? (save?.mapTimes[chapter] ?? save?.sideTimes?.[chapter])!==undefined :
        regions[i].chapters.every(c=>(save?.mapTimes[c] ?? save?.sideTimes?.[c])!==undefined);
      const current=detail ? chapter===currentChapter : regions[i].chapters.includes(currentChapter);
      button.disabled=detail ? !choices.includes(i) : !canVisitRegion(save,i,preview);
      if(current) {
        button.setAttribute('aria-current','location');
        button.append(pixels(pennantPixels));
        if(point.x>88) button.classList.add('flag-left');
      } else if(done && !(detail && bonusById(chapter))) {
        button.className='lit';
        button.append(pixels(lanternPixels));
      } else if(!button.disabled) button.className='available';
      if(detail && bonusById(chapter)){
        const arch=pixels([
          '....kkkkk....','..kkwwyggkk..','.kygkkLkkgck.','.kgktlWltkck.',
          'kgktLWllltkck','kyklWXZZXakgk','kcklXZllXakbk','kgklXlWZXakck',
          'kckalXZZlakbk','kgktalllXtkck','kygktttttkgck','kkkkkkkkkkkkk'
        ]);
        arch.className='bonus-arch';
        button.classList.add('bonus');
        button.append(arch);
      }
      button.type='button';
      button.setAttribute('aria-label',name);
      if(!button.disabled) button.title=name;
      if(detail && done){
        const best=levelBest(save,chapter)!;
        const marks=document.createElement('span');
        marks.className='stop-stars';
        marks.textContent='★'.repeat(best.stars);
        marks.setAttribute('aria-hidden','true');
        button.append(marks);
        button.title=name+' · '+best.stars+'/3 · '+best.score+' pts';
      }
      button.style.left=point.x+'%';button.style.top=point.y+'%';
      if(!button.disabled) button.onclick=()=>{
        if(i===index()) confirm();
        else {sound();select(i);}
      };
      stops.append(button);
    });
    select(index(),true,fromRegion);
    if(travel && fromRegion!==undefined) {
      caption.textContent=regions[fromRegion].name+' cleared';
      label.textContent='Next · '+regions[region].name;
    }
    title.tabIndex=-1;
    title.focus({preventScroll:true});
  }
  function move(delta:number) {
    if(travel || choices.length<2) return;
    title.focus({preventScroll:true});
    sound();select(choices[(choices.indexOf(index())+delta+choices.length)%choices.length]);
  }
  function confirm() {
    if(travel) return;
    if(!detail && hasZoneMap(id())) {
      sound();detail=true;draw();
    } else if(!go.disabled) {
      panel.close();launch(id());
    }
  }
  function back() {
    sound();
    if(detail) {detail=false;draw();}
    else {panel.close();onClose();}
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  panel.querySelector<HTMLButtonElement>('#atlas-back')!.onclick=back;
  go.onclick=confirm;
  panel.oncancel=e=>{e.preventDefault();back();};
  return {
    get open(){return panel.open;},
    show(progress:StorySave|null,avatar:HTMLElement,focus:number,zoom=false,clear?:LevelRecord,fromRegion?:number) {
      lastLevel.clear();
      save=progress;
      currentChapter=preview ? focus : save?.chapter ?? 0;
      result=clear && {id:focus,...clear};
      region=regionIndex(focus);
      level=Math.max(0,chapters().indexOf(focus));
      detail=zoom && hasZoneMap(focus);
      hero.classList.remove('walking');
      hero.replaceChildren(avatar);
      panel.showModal();
      draw(fromRegion);
    },
    animate(now:number,density=1) {
      if(viewport.hasAttribute('aria-busy') || document.hidden) return;
      const redraw=weather(now,detail ? regions[region].name : undefined,density);
      if(!travel) {paths.animate(now,redraw);return;}
      // Start on the visible departure frame. A loading hitch or background tab
      // mustn't consume the walk while the player can't see it.
      travel.elapsed+=Math.min(100,now-(travel.lastFrame ?? now));
      travel.lastFrame=now;
      paths.animate(travel.elapsed,redraw);
      if(paths.moving) return;
      travel.arrived??=travel.elapsed;
      if(travel.elapsed-travel.arrived>=650) {
        detail=true;
        draw();
      }
    },
    key(e:KeyboardEvent) {
      const key=e.key;
      if(key==='Tab') return;
      if(key==='Escape' || key==='Backspace') {if(!e.repeat) back();}
      else if(key==='ArrowLeft' || key==='ArrowUp') move(-1);
      else if(key==='ArrowRight' || key==='ArrowDown') move(1);
      else if(key==='Enter' || key===' ') {
        if(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return;
        if(!e.repeat) confirm();
      }
      else return;
      e.preventDefault();
    },
    pad(press:number,nav:number) {
      if(press&(Pad.crouch|Pad.menu)) back();
      else if(press&Pad.jump) confirm();
      else if(nav) move(nav&(Pad.up|Pad.left) ? -1 : 1);
    }
  };
}
