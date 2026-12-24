import { availableStops, canVisitRegion, chapterAction, hasZoneMap, mountainStops, regionIndex, regions, selectedChapter } from './atlas.ts';
import { atlasWeather } from './atlas-weather.ts';
import { atlasPaths } from './atlas-paths.ts';
import { FIRST_MOUNTAIN_CHAPTER, formatMapTime, storyChapterName, storyLevelNumber, type StorySave } from './story.ts';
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
  const mountainArt=viewport.querySelector<HTMLImageElement>('.atlas-mountains')!;
  const status=panel.querySelector<HTMLElement>('.atlas-status')!;
  const stops=panel.querySelector<HTMLElement>('.atlas-stops')!;
  const hero=panel.querySelector<HTMLElement>('.atlas-traveller')!;
  const caption=panel.querySelector('small')!;
  const label=panel.querySelector('strong')!;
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
  let result:{id:number;ms:number}|undefined;
  const mountains=()=>detail && regions[region].first===FIRST_MOUNTAIN_CHAPTER;
  const id=()=>regions[region].chapters[level];
  const index=()=>detail ? level : region;

  // Both panoramas load during play. Retry a failed preload when its map opens.
  let artRequest=0;
  async function showArt(snow:boolean) {
    const request=++artRequest;
    const art=snow ? mountainArt : worldArt;
    worldArt.hidden=snow;
    mountainArt.hidden=!snow;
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
      level=lastLevel.get(i) ?? regions[i].chapters.indexOf(selectedChapter(i,save));
    }
    const current=regions[region];
    const chapter=id();
    paths.select(mountains(),mountains() ? level : region,save,preview,reset,fromRegion);
    for(const [j,stop] of Array.from(stops.children).entries()) {
      stop.setAttribute('aria-pressed',String(j===(mountains() ? level : region)));
    }
    const time=save?.mapTimes[chapter];
    const count=current.chapters.filter(c=>save?.mapTimes[c]!==undefined).length;
    const showChapter=detail || !hasZoneMap(chapter);
    const action=showChapter ? chapterAction(save,chapter,preview) : 'Explore';
    go.disabled=action==='Unreached';
    go.querySelector('span')!.textContent=action;
    const timing=result?.id===chapter ? '   •   Replay '+formatMapTime(result.ms) :
      time!==undefined ? '   •   '+formatMapTime(time) : '';
    caption.textContent=showChapter ? 'Level '+storyLevelNumber(chapter)+timing :
      preview ? 'Preview   •   '+current.chapters.length+' levels' : count+' / '+current.chapters.length+' cleared';
    label.textContent=showChapter ? storyChapterName(chapter) : current.name;
  }

  function draw(fromRegion?:number) {
    travel=fromRegion!==undefined && !detail && hasZoneMap(id()) ? {elapsed:0} : undefined;
    panel.classList.toggle('travelling',!!travel);
    stops.inert=!!travel;
    title.textContent=detail ? regions[region].name : 'World map';
    panel.classList.toggle('mountains',mountains());
    void showArt(mountains());
    stops.replaceChildren();
    choices=availableStops(save,detail ? region : undefined,preview);
    prev.disabled=next.disabled=choices.length<2;
    const points=mountains() ? mountainStops : regions;
    points.forEach((point,i)=>{
      const button=document.createElement('button');
      const chapter=regions[region].chapters[i];
      const name=mountains() ? storyChapterName(chapter) : regions[i].name;
      const done=mountains() ? save?.mapTimes[chapter]!==undefined :
        regions[i].chapters.every(c=>save?.mapTimes[c]!==undefined);
      const current=mountains() ? chapter===currentChapter : regions[i].chapters.includes(currentChapter);
      button.disabled=mountains() ? !choices.includes(i) : !canVisitRegion(save,i,preview);
      if(current) {
        button.setAttribute('aria-current','location');
        button.append(pixels(pennantPixels));
        if(point.x>88) button.classList.add('flag-left');
      } else if(done) {
        button.className='lit';
        button.append(pixels(lanternPixels));
      } else if(!button.disabled) button.className='available';
      button.type='button';
      button.setAttribute('aria-label',name);
      if(!button.disabled) button.title=name;
      button.style.left=point.x+'%';button.style.top=point.y+'%';
      if(!button.disabled) button.onclick=()=>{
        if(detail && !mountains() && region!==i) {back();select(i);}
        else if(i===(mountains() ? level : region)) confirm();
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
    show(progress:StorySave|null,avatar:HTMLElement,focus:number,zoom=false,ms?:number,fromRegion?:number) {
      lastLevel.clear();
      save=progress;
      currentChapter=preview ? focus : save?.chapter ?? 0;
      result=ms===undefined ? undefined : {id:focus,ms};
      region=regionIndex(focus);
      level=Math.max(0,regions[region].chapters.indexOf(focus));
      detail=zoom && hasZoneMap(focus);
      hero.classList.remove('walking');
      hero.replaceChildren(avatar);
      panel.showModal();
      draw(fromRegion);
    },
    animate(now:number,density=1) {
      if(viewport.hasAttribute('aria-busy') || document.hidden) return;
      const redraw=weather(now,mountains(),density);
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
