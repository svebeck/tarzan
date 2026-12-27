import {Pad} from './controller.ts';
import {pixels} from './pixel-sheet.ts';
import {pickupPixels} from './pickup-pixels.ts';
import {repairKitPrice,type MiningTool} from './goldshaft.ts';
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
      <div><output></output>
        <div class="lift-offer" hidden>
          <p>Pay once for unlimited rides to the lodge and all connected stops.</p>
          <span></span>
          <button></button>
        </div>
        <nav aria-label="Destinations"></nav>
      </div>
    </section>
    <div class="anvil-repairs" hidden></div>`;
  stage.append(dialog);
  const heading=dialog.querySelector('strong')!;
  const lift=dialog.querySelector('section')!;
  const repairs=dialog.querySelector<HTMLElement>('.anvil-repairs')!;
  const close=dialog.querySelector('button')!;
  const offer=dialog.querySelector<HTMLElement>('.lift-offer')!;
  const balance=offer.querySelector('span')!;
  const buy=offer.querySelector('button')!;
  const destinations=dialog.querySelector('nav')!;
  const indicator=dialog.querySelector('output')!;
  const ctx=dialog.querySelector('canvas')!.getContext('2d')!;
  const car=pixels(cabin);
  let rider:HTMLCanvasElement;
  let moving=false;
  function paint(scroll:number,landing=true){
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
    if(landing){
      ctx.fillStyle='#886449';ctx.fillRect(0,91,96,7);
      ctx.fillStyle='#edb661';ctx.fillRect(0,91,96,2);
    }
    for(const x of [39,55]){
      ctx.fillStyle='#a5a1aa';ctx.fillRect(x,0,2,12);
      ctx.fillStyle='#584559';
      for(let y=-4+Math.round(scroll%4);y<12;y+=4)ctx.fillRect(x,y,1,2);
    }
    ctx.drawImage(car,17,91-car.height);
    ctx.drawImage(rider,24,44);
  }
  function show(game:Game,from:number,start:()=>void,installed:()=>void){
    const mine=game.goldshaft!;
    if(moving || dialog.open)return;
    heading.textContent='Mine lift';
    repairs.hidden=true;
    lift.hidden=false;
    destinations.replaceChildren();
    rider=hero();
    paint(0);
    offer.hidden=mine.stations.has(from);
    destinations.hidden=!offer.hidden;
    if(!offer.hidden){
      const cost=mine.stopPrice(from),left=mine.gold-cost;
      indicator.textContent='Lift at '+from+' m';
      balance.textContent=mine.gold+' G on hand · '+(left<0 ? 'Need '+(-left)+' G more' : left+' G remaining');
      buy.textContent='Install lift · '+cost+' G';
      buy.disabled=left<0;
      buy.onclick=()=>{
        if(!dialog.open || mine.station(game)!==from || !mine.install(game))return;
        installed();
        dialog.close();
      };
      dialog.showModal();
      (buy.disabled ? close : buy).focus();
      return;
    }
    const stops=[...mine.stations].sort((a,b)=>a-b);
    indicator.textContent='Connected stops · '+stops.length;
    for(const d of stops){
      const button=document.createElement('button');
      button.textContent=d ? d+' m · '+mine.title(d) : 'Surface lodge';
      if(d===from){
        button.disabled=true;
        button.setAttribute('aria-current','location');
        button.textContent+=' · Here';
        destinations.append(button);
        continue;
      }
      button.onclick=()=>{
        if(moving)return;
        moving=true;
        close.disabled=true;
        dialog.setAttribute('data-moving','');
        destinations.inert=true;
        button.setAttribute('data-target','');
        start();
        const duration=1000+Math.min(1400,Math.abs(d-from)*5);
        const begin=performance.now();
        const centres=Array.from(destinations.children,el=>{
          const row=el as HTMLElement;
          return row.offsetTop+row.offsetHeight/2;
        });
        let lower=1;
        function ride(now:number){
          const t=Math.min(1,Math.max(0,(now-begin)/duration));
          const f=t*t*(3-2*t);
          const depth=from+(d-from)*f;
          paint(Math.sign(from-d)*f*duration*.16,t<.05 || t>.95);
          indicator.textContent=(d<from?'↑ ':'↓ ')+Math.round(depth)+' m';
          while(lower<stops.length-1 && depth>stops[lower])lower++;
          while(lower>1 && depth<stops[lower-1])lower--;
          const upper=lower-1;
          const fraction=(depth-stops[upper])/(stops[lower]-stops[upper]);
          const pos=centres[upper]+(centres[lower]-centres[upper])*fraction;
          destinations.style.setProperty('--car-y',pos+'px');
          destinations.scrollTop=pos-destinations.clientHeight/2;
          if(t<1){requestAnimationFrame(ride);return;}
          if(mine.ride(game,d))arrive();
          moving=false;
          close.disabled=false;
          destinations.inert=false;
          dialog.removeAttribute('data-moving');
          dialog.close();
        }
        requestAnimationFrame(ride);
      };
      destinations.append(button);
    }
    dialog.showModal();
    const rows=destinations.querySelectorAll<HTMLButtonElement>('button:enabled');
    rows[from ? 0 : rows.length-1].focus();
  }
  function showRepairs(game:Game,repaired:()=>void,mode:'anvil'|'kit'){
    const mine=game.goldshaft!;
    const field=mode==='kit';
    if(moving || dialog.open || (field ? !mine.repairKit : !mine.atAnvil(game)))return;
    const all=mine.repairQuote('all');
    if(field && !all.price){mine.notice='All tools in good condition · Kit kept';return;}
    heading.textContent=field ? 'Repair kit' : 'Lodge anvil';
    lift.hidden=true;
    repairs.hidden=false;
    const funds=document.createElement('output');
    funds.textContent=field ? 'Choose one tool to restore to 100%. Uses your kit.' :
      mine.gold+' G on hand'+(all.price>mine.gold ? ' · Need '+(all.price-mine.gold)+' G more for all' : '');
    repairs.replaceChildren(funds);
    function option(title:string,price:string,disabled:boolean,action:()=>boolean,tool?:MiningTool){
      const button=document.createElement('button');
      if(tool)button.append(pixels(pickupPixels[tool]));
      const name=document.createElement('span'),cost=document.createElement('b');
      name.textContent=title;
      cost.textContent=price;
      button.append(name,cost);
      button.disabled=disabled;
      button.onclick=()=>{
        if(!dialog.open || !action())return;
        repaired();
        dialog.close();
      };
      repairs.append(button);
    }
    if(!field && all.price)option('Repair All',all.price+' G',mine.gold<all.price,()=>mine.repair(game,'all'));
    if(field)all.tools.sort((a,b)=>mine.condition(a)-mine.condition(b));
    for(const tool of all.tools){
      const {price,label}=mine.repairQuote(tool);
      option(label+' · '+mine.condition(tool)+'%',field ? 'Use kit' : price+' G',!field && mine.gold<price,
        ()=>field ? mine.useRepairKit(game,tool) : mine.repair(game,tool),tool);
    }
    if(!field){
      option('Repair kit',mine.repairKit ? 'Packed 1/1' : repairKitPrice+' G',
        mine.repairKit || mine.gold<repairKitPrice,()=>mine.buyRepairKit(game));
      const tip=document.createElement('output');
      tip.textContent='Carry one kit. Fully repair one tool anywhere.';
      repairs.append(tip);
    }
    dialog.showModal();
    (repairs.querySelector<HTMLButtonElement>('button:enabled') ?? close).focus();
  }
  dialog.oncancel=e=>e.preventDefault();
  close.onclick=()=>dialog.close();
  function move(direction:number){
    if(!repairs.hidden){
      const rows=[close,...repairs.querySelectorAll<HTMLButtonElement>('button:enabled')];
      const index=rows.findIndex(row=>row===document.activeElement);
      rows[(index+direction+rows.length)%rows.length].focus();
      return;
    }
    if(!offer.hidden){
      (buy.disabled || document.activeElement===buy ? close : buy).focus();
      return;
    }
    const rows=[...destinations.querySelectorAll<HTMLButtonElement>('button:enabled')];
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
  return {dialog,show,showRepairs,key,pad};
}
