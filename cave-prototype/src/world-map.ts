import { chapterAction, mountainStops, regionIndex, regions, selectedChapter } from './atlas.ts';
import { atlasWeather } from './atlas-weather.ts';
import { atlasPaths } from './atlas-paths.ts';
import { FIRST_MOUNTAIN_CHAPTER, formatMapTime, storyChapterName, storyLevelNumber, type StorySave } from './story.ts';
import { Pad } from './controller.ts';
import { lanternPixels } from './emberdeep.ts';
import { pixels } from './pixel-sheet.ts';

export function worldMap(preview:boolean,launch:(id:number)=>void,onClose:()=>void,sound:()=>void) {
  const panel=document.querySelector<HTMLDialogElement>('#atlas')!;
  const title=panel.querySelector('h2')!;
  const viewport=panel.querySelector<HTMLElement>('.atlas-viewport')!;
  const stops=panel.querySelector<HTMLElement>('.atlas-stops')!;
  const hero=panel.querySelector<HTMLElement>('.atlas-traveller')!;
  const caption=panel.querySelector('small')!;
  const label=panel.querySelector('strong')!;
  const go=panel.querySelector<HTMLButtonElement>('#atlas-go')!;
  const weather=atlasWeather(panel.querySelector('canvas')!);
  const paths=atlasPaths(viewport.querySelector<HTMLElement>('.atlas-land')!,hero,center);
  let region=0,level=0,detail=false;
  const lastLevel=new Map<number,number>();
  let save:StorySave|null=null;
  let result:{id:number;ms:number}|undefined;
  const mountains=()=>detail && regions[region].first===FIRST_MOUNTAIN_CHAPTER;
  const id=()=>regions[region].chapters[level];
  const index=()=>detail ? level : region;
  const length=()=>detail ? regions[region].chapters.length : regions.length;

  function center() {
    if(!panel.open || viewport.scrollWidth<=viewport.clientWidth) return;
    viewport.scrollLeft=viewport.scrollWidth*parseFloat(hero.style.left)/100-viewport.clientWidth/2;
  }
  new ResizeObserver(()=>center()).observe(viewport);

  function select(i:number,reset=false) {
    if(detail) level=i;
    else if(region!==i) {
      lastLevel.set(region,level);
      region=i;
      level=lastLevel.get(i) ?? regions[i].chapters.indexOf(selectedChapter(i,save));
    }
    const current=regions[region];
    const chapter=id();
    paths.select(mountains(),mountains() ? level : region,save,preview,reset);
    for(const [j,stop] of Array.from(stops.children).entries()) {
      stop.setAttribute('aria-pressed',String(j===(mountains() ? level : region)));
    }
    const time=save?.mapTimes[chapter];
    const count=current.chapters.filter(c=>save?.mapTimes[c]!==undefined).length;
    const action=detail ? chapterAction(save,chapter,preview) : 'Explore';
    go.disabled=action==='Unreached';
    go.querySelector('span')!.textContent=action;
    const timing=result?.id===chapter ? '   •   Replay '+formatMapTime(result.ms) :
      time!==undefined ? '   •   '+formatMapTime(time) : '';
    caption.textContent=detail ? 'Level '+storyLevelNumber(chapter)+timing :
      preview ? 'Preview   •   '+lengthLabel(current.chapters.length) : count+' / '+current.chapters.length+' cleared';
    label.textContent=detail ? storyChapterName(chapter) : current.name;
  }
  function lengthLabel(count:number) { return count===1 ? '1 level' : count+' levels'; }

  function draw() {
    title.textContent=detail ? regions[region].name : 'World map';
    panel.classList.toggle('mountains',mountains());
    stops.replaceChildren();
    const points=mountains() ? mountainStops : regions;
    points.forEach((point,i)=>{
      const button=document.createElement('button');
      const chapter=regions[region].chapters[i];
      const name=mountains() ? storyChapterName(chapter) : regions[i].name;
      const done=mountains() ? save?.mapTimes[chapter]!==undefined :
        regions[i].chapters.every(c=>save?.mapTimes[c]!==undefined);
      const here=mountains() ? chapter===(save?.chapter ?? 0) : i===regionIndex(save?.chapter ?? 0);
      button.className=done ? 'lit' : here || preview ? 'available' : '';
      if(done) button.append(pixels(lanternPixels));
      button.type='button';
      button.setAttribute('aria-label',name);
      button.title=name;
      button.style.left=point.x+'%';button.style.top=point.y+'%';
      button.onclick=()=>{
        if(detail && !mountains() && region!==i) {back();select(i);}
        else if(i===(mountains() ? level : region)) confirm();
        else {sound();select(i);}
      };
      stops.append(button);
    });
    select(index(),true);
    title.tabIndex=-1;
    title.focus({preventScroll:true});
  }
  function move(delta:number) {
    title.focus({preventScroll:true});
    sound();select((index()+delta+length())%length());
  }
  function confirm() {
    if(!detail) {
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
  panel.querySelector<HTMLButtonElement>('#atlas-prev')!.onclick=()=>move(-1);
  panel.querySelector<HTMLButtonElement>('#atlas-next')!.onclick=()=>move(1);
  panel.querySelector<HTMLButtonElement>('#atlas-back')!.onclick=back;
  go.onclick=confirm;
  panel.oncancel=e=>{e.preventDefault();back();};
  return {
    get open(){return panel.open;},
    show(progress:StorySave|null,avatar:HTMLElement,focus:number,zoom=false,ms?:number) {
      lastLevel.clear();
      save=progress;
      result=ms===undefined ? undefined : {id:focus,ms};
      region=regionIndex(focus);
      level=Math.max(0,regions[region].chapters.indexOf(focus));
      detail=zoom;
      hero.classList.remove('walking');
      hero.replaceChildren(avatar);
      panel.showModal();
      draw();
    },
    animate(now:number) {paths.animate(now,weather(now,mountains()));},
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
