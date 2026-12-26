import {Pad} from './controller.ts';
import {pixels} from './pixel-sheet.ts';
import {cabin} from './goldshaft-art.ts';
import type {Game} from './game.ts';
import './goldshaft-lift.css';

export function mineLift(stage:HTMLElement,hero:()=>HTMLCanvasElement,arrive:()=>void){
  const dialog=document.createElement('dialog');
  dialog.id='mine-lift';
  dialog.setAttribute('aria-labelledby','lift-heading');
  dialog.innerHTML=`
    <header><strong id="lift-heading">Mine lift</strong><button>Close</button></header>
    <section><canvas width="96" height="114" aria-hidden="true"></canvas>
      <div><output></output><nav aria-label="Destinations"></nav></div>
    </section>`;
  stage.append(dialog);
  const close=dialog.querySelector('button')!;
  const destinations=dialog.querySelector('nav')!;
  const indicator=dialog.querySelector('output')!;
  const ctx=dialog.querySelector('canvas')!.getContext('2d')!;
  const car=pixels(cabin);
  let rider:HTMLCanvasElement;
  let moving=false;
  function paint(scroll:number){
    ctx.fillStyle='#100b1b';
    ctx.fillRect(0,0,96,114);
    for(const x of [6,86]){
      ctx.fillStyle='#555064';ctx.fillRect(x,0,4,114);
      ctx.fillStyle='#a5a1aa';ctx.fillRect(x,0,1,114);
    }
    for(let i=-1;i<5;i++){
      const y=i*34+Math.round(scroll%34);
      ctx.fillStyle='#391f30';ctx.fillRect(0,y,96,7);
      ctx.fillStyle='#8c5341';ctx.fillRect(0,y,96,1);
      for(const x of [4,84]){
        ctx.fillStyle='#756776';ctx.fillRect(x,y,8,7);
        ctx.fillStyle='#dfa75a';ctx.fillRect(x+3,y+2,2,2);
      }
    }
    ctx.fillStyle='#a5a1aa';
    for(const x of [40,56])ctx.fillRect(x,0,1,10);
    ctx.drawImage(car,17,91-car.height);
    ctx.drawImage(rider,24,44);
  }
  function show(game:Game,from:number,start:()=>void){
    const mine=game.goldshaft!;
    if(moving || dialog.open || mine.stations.size<2)return;
    const stops=[...mine.stations].filter(d=>d!==from).sort((a,b)=>a-b);
    destinations.replaceChildren();
    rider=hero();
    paint(0);
    indicator.textContent=from ? from+' m · '+mine.title(from) : 'Surface lodge';
    for(const d of stops){
      const button=document.createElement('button');
      button.textContent=d ? d+' m · '+mine.title(d) : 'Surface lodge';
      button.onclick=()=>{
        if(moving)return;
        moving=true;
        close.disabled=true;
        destinations.hidden=true;
        start();
        const duration=1000+Math.min(1400,Math.abs(d-from)*5);
        const begin=performance.now();
        function ride(now:number){
          const t=Math.min(1,Math.max(0,(now-begin)/duration));
          const f=t*t*(3-2*t);
          paint(Math.sign(from-d)*f*duration*.16);
          indicator.textContent=(d<from?'↑ ':'↓ ')+Math.round(from+(d-from)*f)+' m';
          if(t<1){requestAnimationFrame(ride);return;}
          if(mine.ride(game,d))arrive();
          moving=false;
          close.disabled=false;
          destinations.hidden=false;
          dialog.close();
        }
        requestAnimationFrame(ride);
      };
      destinations.append(button);
    }
    dialog.showModal();
    const initial=from ? destinations.firstElementChild : destinations.lastElementChild;
    (initial as HTMLButtonElement).focus();
  }
  dialog.oncancel=e=>e.preventDefault();
  close.onclick=()=>dialog.close();
  function move(direction:number){
    const rows=[...destinations.querySelectorAll('button')];
    const index=rows.findIndex(row=>row===document.activeElement);
    rows[(Math.max(0,index)+direction+rows.length)%rows.length].focus();
  }
  function confirm(){
    const el=document.activeElement;
    if(el instanceof HTMLButtonElement && dialog.contains(el))el.click();
  }
  function pad(press:number){
    if(moving)return;
    if(press&(Pad.menu|Pad.crouch))dialog.close();
    else if(press&(Pad.use|Pad.jump))confirm();
    else if(press&Pad.up)move(-1);
    else if(press&Pad.down)move(1);
  }
  function key(e:KeyboardEvent){
    if(e.code==='Tab' || e.ctrlKey || e.metaKey || e.altKey)return;
    e.preventDefault();
    if(moving)return;
    if(e.code==='ArrowUp' || e.code==='KeyW')move(-1);
    else if(e.code==='ArrowDown' || e.code==='KeyS')move(1);
    else if(!e.repeat && e.code==='Escape')dialog.close();
    else if(!e.repeat && ['KeyE','Enter','Space'].includes(e.code))confirm();
  }
  return {dialog,show,key,pad};
}
