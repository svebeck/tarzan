import type {Game} from './game.ts';
import {stock,wares} from './mora.ts';
import {Pad} from './controller.ts';
import {chambers} from './forgotten-depths.ts';
import {enhancements,mora} from './depths-art.ts';
import {merchandise,shopInterior} from './mora-art.ts';
import {pixels} from './pixel-sheet.ts';
import {coinPixels,corePixels,depthArrow} from './game-hud.ts';
import './mora.css';

const kit={shovel:'spade',pickaxe:'hammer',drill:'cooler',grapple:'cable',jet:'twin',oxygen:'mask'} as const;

export function moraUI(stage:HTMLElement,current:()=>Game,hero:()=>HTMLElement,pause:()=>void,resume:()=>void){
  const button=document.createElement('button'),hud=document.createElement('div'),dialog=document.createElement('dialog');
  button.id='mora-talk';hud.id='purse';dialog.id='mora';
  const coin=pixels(coinPixels);
  const counters=document.createElement('div');
  counters.className='mine-counters';
  function counter(name:string,icon:HTMLCanvasElement){
    const row=document.createElement('span'),value=document.createElement('span');
    row.title=name;
    row.setAttribute('role','img');
    row.append(icon,value);
    counters.append(row);
    function update(text:string){
      if(value.textContent!==text){
        value.textContent=text;
        row.setAttribute('aria-label',name+' '+text);
      }
      const hidden=text.length===0;
      if(row.hidden!==hidden)row.hidden=hidden;
    }
    return {row,update};
  }
  const gold=counter('Gold',coin),cores=counter('Cores',pixels(corePixels)),depth=counter('Depth',pixels(depthArrow));
  const warning=document.createElement('div');
  warning.className='mine-warning';
  warning.innerHTML='<strong></strong><div><i></i></div><span></span>';
  const title=warning.querySelector('strong')!,bar=warning.querySelector('i')!,detail=warning.querySelector('span')!;
  dialog.setAttribute('aria-label','Mora’s shop');
  hud.hidden=button.hidden=true;
  dialog.innerHTML=`
    <div class="mora-heading"><div><strong>Mora the Crooked</strong><p></p></div><b></b><button>Close</button></div>
    <section aria-label="Shop shelves"><div class="shop-walker" aria-hidden="true"></div></section>
    <output role="status"></output>
    <div class="shop-actions"><span></span><button class="buy"></button></div>`;
  dialog.querySelector('.mora-heading')!.prepend(pixels(mora));
  const effectLabel=document.createElement('span');
  effectLabel.className='purse-status';
  hud.append(counters,warning,effectLabel);
  stage.querySelector('.hud-stats')!.append(hud);
  stage.append(button,dialog);
  const close=dialog.querySelector('button')!,buy=dialog.querySelector<HTMLButtonElement>('.buy')!;
  const info=dialog.querySelector('output')!;
  let selected=0;
  const section=dialog.querySelector('section')!;
  const walker=dialog.querySelector<HTMLElement>('.shop-walker')!;
  const walkHint=dialog.querySelector('.shop-actions span')!;
  const touch=window.matchMedia('(pointer:coarse)').matches;
  section.prepend(shopInterior());
  let gamepad=false,walk:Animation|undefined,pending=false;
  let offers:typeof stock=[];
  let rows:HTMLButtonElement[]=[];
  function instructions(){
    walkHint.innerHTML=gamepad?'D-pad · Walk':touch?'Tap an item':'<kbd>←</kbd> <kbd>→</kbd> Walk';
    const item=offers[selected],g=current();
    const reason=g.expedition!.purse.restriction(g,item);
    buy.disabled=!!reason;
    buy.textContent=reason || ('seconds' in item?'Buy & drink':'Buy upgrade')+' · '+item.cost+' gold';
    if(!reason && (gamepad || !touch)){
      const key=document.createElement('kbd');
      key.textContent=gamepad?'A':'E';
      buy.prepend(key,' ');
    }
  }
  function select(index:number,initial=false){
    const target=(index+rows.length)%rows.length;
    if(!initial && target===selected)return;
    selected=target;
    pending=false;
    const x=(selected+.5)*100/3;
    const from=walker.offsetLeft;
    walk?.cancel();
    walker.style.left=x+'%';
    const distance=walker.offsetLeft-from;
    walker.classList.toggle('walking',!initial && !!distance);
    walker.classList.toggle('west',initial ? selected===2 : distance<0);
    if(!initial && distance){
      walk=walker.animate([{left:from+'px'},{left:x+'%'}],{
        duration:Math.max(120,Math.abs(distance)*900/section.clientWidth),easing:'steps('+Math.abs(distance)+')'
      });
      walk.onfinish=()=>{
        walk=undefined;
        walker.classList.remove('walking');
        if(pending && dialog.open)buy.click();
      };
    }else walk=undefined;
    const w=offers[selected];
    rows.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    info.textContent=w.help+('seconds' in w && w.seconds?' · '+w.seconds+'s':'');
    instructions();
    rows[selected].focus({preventScroll:true});
  }
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>{
    pending=false;
    walk?.cancel();
    walk=undefined;
    resume();
  };
  buy.onclick=()=>{
    if(!dialog.open)return;
    if(walk){pending=true;return;}
    const g=current();
    const item=offers[selected];
    if(g.expedition!.purse.buy(g,stock.indexOf(item))){
      g.expedition!.notice=item.name+' · '+item.help;
      dialog.close();
    }
  };
  function open(){
    const g=current(),p=g.expedition?.purse,near=p?.near(g);
    if(!near || !p || dialog.open)return false;
    pause();
    button.hidden=true;
    walker.replaceChildren(hero());
    dialog.querySelector('p')!.textContent='“'+p.greeting(g,near)+'”';
    dialog.querySelector('b')!.textContent=p.coins+' gold';
    offers=near.items.map(id=>stock.find(item=>item.id===id)!);
    rows=offers.map((item,i)=>{
      const row=document.createElement('button');
      const brew='seconds' in item,owned=!brew && p.upgrades.has(item.id);
      row.classList.toggle('owned',owned);
      row.style.left=i*100/3+'%';
      row.innerHTML='<span>'+item.name+'</span><small>'+(brew?'Brew':'Permanent')+'</small><b>'+(owned?'Owned':item.cost+' G')+'</b>';
      const icon=pixels(merchandise[item.id]);
      icon.style.width=icon.width*1.5/336*100+'cqw';
      row.append(icon);
      row.setAttribute('aria-label',item.name+', '+(brew?'brew':'permanent upgrade')+', '+(owned?'owned':item.cost+' gold'));
      row.onfocus=()=>{if(selected!==i)select(i);};
      row.onclick=()=>select(i);
      return row;
    });
    section.querySelectorAll('button').forEach(row=>row.remove());
    section.append(...rows);
    dialog.showModal();
    const first=offers.findIndex(w=>!p.restriction(g,w));
    select(first<0 ? 0 : first,true);
    return true;
  }
  button.onclick=open;
  const badges=Object.entries(kit).map(([name,id])=>{
    const slot=stage.querySelector<HTMLElement>(name==='jet'?'#fuel':name==='oxygen'?'#oxygen':'[data-tool="'+name+'"]')!;
    const icon=pixels(enhancements[id]);icon.className='better-tool';
    const title=chambers.find(c=>c.id===id)!.label;
    return {slot,id,icon,title};
  });
  let prior:Game|undefined,revision=-1;
  function update(pad:boolean,blocked:boolean,pendingGold=0){
    gamepad=pad;
    const g=current(),e=g.expedition,p=e?.purse;
    const mine=g.goldshaft;
    const currentRevision=mine ? mine.tanks+mine.pickLevel+mine.drillLevel : e?.revision ?? -1;
    if(g!==prior || revision!==currentRevision){
      for(const {slot,id,icon,title} of badges){
        const label=mine && (id==='twin' && mine.tanks ? 'Jet pack · '+mine.fuelLimit+' seconds of thrust' :
          id==='hammer' && mine.pickLevel ? mine.pickName :
          id==='cooler' && mine.cooled ? mine.drillName : undefined);
        const improved=!!label || !!e?.relics.has(id);
        if(improved)slot.title=label ?? title;
        if(improved && !slot.contains(icon)){
          slot.append(icon);
          icon.animate([{transform:'scale(1.7)',filter:'brightness(3)'},{transform:'scale(1)'}],{duration:540});
        }else if(!improved && slot.contains(icon)){icon.remove();slot.removeAttribute('title');}
        slot.classList.toggle('improved',improved);
      }
      revision=currentRevision;prior=g;
    }
    hud.toggleAttribute('data-mine',!!mine);
    const showPurse=p && (p.upgrades.size || p.taken.size || p.active || p.lock || p.lost || p.coins);
    hud.hidden=blocked || (!mine && !showPurse);
    button.hidden=blocked || !p?.near(g);
    const action=pad?'RT · Trade with Mora':touch?'Trade with Mora':'E / Left-click · Trade with Mora';
    if(!button.hidden && button.textContent!==action)button.textContent=action;
    if(hud.hidden)return;
    effectLabel.hidden=!!mine;
    if(mine){
      const {signal,hot,dose,suit,spores,cloud,sick,filter}=mine.exposure;
      const radiation=signal>0 || dose>0;
      warning.hidden=!radiation && !cloud && !spores;
      if(!warning.hidden){
        const label=radiation ? 'Geiger '+Math.ceil(signal*100)+'%' : sick ? 'Cave sickness' : 'Toxic spores';
        const status=radiation ? suit ? 'Suit sealed' : hot ? 'Dose '+Math.floor(dose*100)+'%' : dose ? 'Recovering' : 'Radiation' :
          filter ? 'Mask sealed' : cloud ? 'Find fresh air' : 'Recovering';
        if(title.textContent!==label)title.textContent=label;
        if(detail.textContent!==status)detail.textContent=status;
        warning.classList.toggle('toxic',!radiation);
        warning.classList.toggle('danger',radiation ? hot && !suit : sick);
        bar.style.width=Math.ceil(16*(radiation ? signal : filter ? 1 : spores))*6.25+'%';
      }
      gold.update(String(mine.gold-pendingGold));
      cores.update(mine.cores ? String(mine.cores) : '');
      depth.update(mine.depth(g.player.translation().y)+'m');
      return;
    }
    if(!p)return;
    const effect=wares.find(w=>w.id===p.active);
    const bearing=p.bearing(g.player.translation());
    gold.update(String(p.coins-pendingGold));
    cores.update('');
    depth.update('');
    warning.hidden=true;
    const effectText=p.lock?'Cooling '+Math.ceil(p.lock)+'s':p.bonus?'♥ +'+p.bonus:
      effect?effect.name+' '+Math.ceil(p.remaining)+'s':'';
    const text=[effectText,p.hiccup?'Hic!':'',bearing].filter(Boolean).join(' · ');
    if(effectLabel.textContent!==text)effectLabel.textContent=text;
  }
  return {dialog,open,update,hud,goldBalance:gold.row,
    rewardSlot(id:string){return badges.find(b=>b.id===id)?.slot;},
    pad(press:number){
      if(press && !gamepad){gamepad=true;instructions();}
      if(press&(Pad.menu|Pad.crouch))dialog.close();
      else if(press&Pad.jump)buy.click();
      else if(press&(Pad.down|Pad.right))select(selected+1);
      else if(press&(Pad.up|Pad.left))select(selected-1);
    },
    key(ev:KeyboardEvent){
      if(gamepad){gamepad=false;instructions();}
      if(ev.code==='Tab')return;
      ev.preventDefault();
      if(ev.repeat)return;
      if(ev.code==='Escape')dialog.close();
      if(ev.code==='KeyE')buy.click();
      if(['ArrowDown','KeyS','ArrowRight','KeyD'].includes(ev.code))select(selected+1);
      if(['ArrowUp','KeyW','ArrowLeft','KeyA'].includes(ev.code))select(selected-1);
      if(ev.code==='Enter'||ev.code==='Space'){if(document.activeElement===close)dialog.close();else buy.click();}
    }
  };
}
