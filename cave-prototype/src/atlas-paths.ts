import {zoneMap,trailStates,worldTrail} from './atlas-routes.ts';
import {regions,zoneBonus} from './atlas.ts';
import type {StorySave} from './story.ts';

export function atlasPaths(land:HTMLElement,hero:HTMLElement,center:()=>void,occupy:(index:number)=>void) {
  const effects=land.querySelector('canvas')!;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.width=effects.width;canvas.height=effects.height;
  effects.before(canvas);
  const ctx=canvas.getContext('2d')!,light=effects.getContext('2d')!;
  const w=canvas.width/100,h=canvas.height/100;
  let trail=worldTrail,position=0,target=0,start=0,began=0,duration=0;
  let active=-1,destination=-1;
  let states:ReturnType<typeof trailStates>=[];
  let opening=false;
  let branch:ReturnType<typeof zoneBonus>;
  let source=-1,exit=-1;
  const pause=650,unfurl=900;

  function paint(progress=1) {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.lineJoin='round';ctx.lineCap='round';
    active=states.indexOf('active');
    for(const [i,state] of states.entries()) {
      const from=trail.distances[i],to=trail.distances[i+1];
      const a=trail.at(from),b=trail.at(to);
      function trace(end:number) {
        ctx.beginPath();
        ctx.moveTo(a.x*w,a.y*h);
        for(const p of trail.points) {
          if(p.distance>from && p.distance<end) ctx.lineTo(p.x*w,p.y*h);
        }
        const last=trail.at(end);
        ctx.lineTo(last.x*w,last.y*h);
      }
      function stroke(width:number,color:string|CanvasGradient) {
        ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
      }
      trace(to);
      if(state==='mist' || (i===active && progress<1)) {
        const fade=ctx.createLinearGradient(a.x*w,a.y*h,b.x*w,b.y*h);
        fade.addColorStop(0,'#e1e4ffb0');fade.addColorStop(.58,'#cdd8ff48');fade.addColorStop(1,'#e1e4ff90');
        stroke(3.5,'#21163273');stroke(1.7,fade);
        if(state==='mist' || !progress) continue;
        trace(from+(to-from)*progress);
      }
      stroke(5,'#35142ae6');stroke(3.6,'#cf6421');stroke(2.2,'#ffcb51');
      stroke(.9,state==='active' ? '#fffedb' : '#ffe997');
    }
    if(branch){
      const {x,y}=branch.stop;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(trail.stops[source].x*w,trail.stops[source].y*h);
      ctx.lineTo(x*w,y*h);
      ctx.lineTo(trail.stops[exit].x*w,trail.stops[exit].y*h);
      ctx.setLineDash([4,7]);
      ctx.lineWidth=5;ctx.strokeStyle='#121331';ctx.stroke();
      ctx.lineWidth=2.5;ctx.strokeStyle='#7efaff';ctx.stroke();
      ctx.restore();
    }
  }

  function place(next:number) {
    const p=trail.at(next);
    if(next!==position) hero.classList.toggle('west',p.x<trail.at(position).x);
    position=next;
    hero.style.left=p.x+'%';hero.style.top=p.y+'%';
    center();
  }
  function select(region:number|undefined,index:number,save:StorySave|null,preview:boolean,reset:boolean,fromRegion?:number) {
    if(!reset && destination===index) return;
    const previous=destination;
    destination=index;
    trail=region!==undefined ? zoneMap(region).trail : worldTrail;
    branch=region===undefined ? undefined : zoneBonus(region,save,preview);
    if(region!==undefined && branch){
      source=regions[region].chapters.indexOf(branch.source);
      exit=regions[region].chapters.indexOf(branch.exit);
    }
    states=trailStates(region,save,preview ? index : undefined);
    opening=region===undefined && fromRegion===index-1 && states[index-1]==='active';
    paint(opening ? 0 : 1);
    hero.classList.remove('walking');
    duration=0;
    if(branch && index===trail.stops.length){
      position=trail.distances[source];
      hero.style.left=branch.stop.x+'%';hero.style.top=branch.stop.y+'%';
      center();occupy(index);
      return;
    }
    target=trail.distances[index];
    // Start the reveal on the first frame with the panorama visible.
    began=opening ? -1 : performance.now();
    if(reset) {
      const origin=opening ? index-1 : index;
      position=trail.distances[origin];
      hero.classList.toggle('west',trail.at(position).x>80);
      place(position);
      occupy(origin);
      return;
    }
    // Older saves can have missing chapters between two replayable ones.
    const gap=previous===trail.stops.length || states.slice(Math.min(previous,index),Math.max(previous,index)).includes('mist');
    walk(gap ? 0 : Math.min(1150,210+Math.abs(target-position)*8));
  }
  function walk(ms:number) {
    start=position;
    duration=ms;
    occupy(ms ? -1 : destination);
    hero.classList.toggle('walking',ms>0);
    if(!ms) place(target);
  }

  function animate(now:number,redrawLight:boolean) {
    if(opening) {
      if(began<0) began=now;
      if(now-began<pause) return;
      const progress=Math.min(1,(now-began-pause)/unfurl);
      if(redrawLight || progress===1) paint(progress);
      if(progress<1) {
        if(redrawLight && progress>0) spark(position+progress*(target-position));
        return;
      }
      opening=false;
      began=now;
      walk(Math.min(3400,1050+(target-position)*24));
    }
    if(duration) {
      const t=Math.max(0,Math.min(1,(now-began)/duration));
      place(t===1 ? target : start+(target-start)*t);
      if(t===1) {duration=0;hero.classList.remove('walking');occupy(destination);}
      else return;
    }
    if(active<0 || !redrawLight) return;
    const a=trail.distances[active],b=trail.distances[active+1];
    const t=(now/Math.max(1650,(b-a)*46))%1;
    spark(a+(b-a)*t);
  }
  function spark(distance:number) {
    const p=trail.at(distance);
    const x=Math.round(p.x*w),y=Math.round(p.y*h);
    const glow=light.createRadialGradient(x,y,0,x,y,10);
    glow.addColorStop(0,'#fffcc8');glow.addColorStop(1,'#ff990000');
    light.fillStyle=glow;light.fillRect(x-10,y-10,20,20);
    light.fillStyle='#fffee3';
    light.fillRect(x-1,y-4,2,8);light.fillRect(x-4,y-1,8,2);
  }
  return {select,animate,get moving(){return opening || duration>0;}};
}
