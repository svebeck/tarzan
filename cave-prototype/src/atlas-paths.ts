import {mountainTrail,trailStates,worldTrail} from './atlas-routes.ts';
import type {StorySave} from './story.ts';

export function atlasPaths(land:HTMLElement,hero:HTMLElement,center:()=>void) {
  const effects=land.querySelector('canvas')!;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.width=effects.width;canvas.height=effects.height;
  effects.before(canvas);
  const ctx=canvas.getContext('2d')!,light=effects.getContext('2d')!;
  const w=canvas.width/100,h=canvas.height/100;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let trail=worldTrail,position=0,target=0,start=0,began=0,duration=0;
  let active=-1;

  function paint(states:ReturnType<typeof trailStates>) {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.lineJoin='round';ctx.lineCap='round';
    active=states.indexOf('active');
    for(const [i,state] of states.entries()) {
      const from=trail.distances[i],to=trail.distances[i+1];
      const a=trail.at(from),b=trail.at(to);
      ctx.beginPath();
      for(const p of trail.points) {
        if(p.distance>=from && p.distance<=to) ctx.lineTo(p.x*w,p.y*h);
      }
      function stroke(width:number,color:string|CanvasGradient) {
        ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
      }
      if(state==='mist') {
        const fade=ctx.createLinearGradient(a.x*w,a.y*h,b.x*w,b.y*h);
        fade.addColorStop(0,'#e1e4ffb0');fade.addColorStop(.58,'#cdd8ff48');fade.addColorStop(1,'#e1e4ff90');
        stroke(3.5,'#21163273');stroke(1.7,fade);
      } else {
        stroke(5,'#35142ae6');stroke(3.6,'#cf6421');stroke(2.2,'#ffcb51');
        stroke(.9,state==='active' ? '#fffedb' : '#ffe997');
      }
    }
  }

  function place(next:number) {
    const p=trail.at(next);
    if(next!==position) hero.classList.toggle('west',p.x<trail.at(position).x);
    position=next;
    hero.style.left=p.x+'%';hero.style.top=p.y+'%';
    center();
  }
  function select(snow:boolean,index:number,save:StorySave|null,preview:boolean,reset:boolean) {
    if(reset || preview) {
      trail=snow ? mountainTrail : worldTrail;
      paint(trailStates(snow,save,preview ? index : undefined));
    }
    const next=trail.distances[index];
    if(!reset && target===next) return;
    if(reset) {
      position=next;
      hero.classList.toggle('west',trail.at(next).x>80);
    }
    start=position;target=next;
    began=performance.now();
    duration=reset || reduced.matches ? 0 : Math.min(1150,210+Math.abs(target-start)*8);
    hero.classList.toggle('walking',duration>0);
    if(!duration) place(target);
  }

  function animate(now:number,redrawLight:boolean) {
    if(duration) {
      const t=reduced.matches ? 1 : Math.max(0,Math.min(1,(now-began)/duration));
      place(t===1 ? target : start+(target-start)*t);
      if(t===1) {duration=0;hero.classList.remove('walking');}
    }
    if(active<0 || !redrawLight) return;
    const a=trail.distances[active],b=trail.distances[active+1];
    const t=(now/Math.max(1650,(b-a)*46))%1;
    const p=trail.at(a+(b-a)*t);
    const x=Math.round(p.x*w),y=Math.round(p.y*h);
    const glow=light.createRadialGradient(x,y,0,x,y,10);
    glow.addColorStop(0,'#fffcc8');glow.addColorStop(1,'#ff990000');
    light.fillStyle=glow;light.fillRect(x-10,y-10,20,20);
    light.fillStyle='#fffee3';
    light.fillRect(x-1,y-4,2,8);light.fillRect(x-4,y-1,8,2);
  }
  return {select,animate};
}
