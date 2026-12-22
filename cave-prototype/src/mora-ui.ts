import type {Game} from './game.ts';
import {wares} from './mora.ts';
import {Pad} from './controller.ts';
import {stalls,chambers} from './forgotten-depths.ts';
import {enhancements} from './depths-art.ts';
import {pixels} from './pixel-sheet.ts';
import './mora.css';

const quips=['Still got all your fingers? Excellent.','Side effects? Such an ugly expression.','The last fellow wanted to fly. Haven’t seen him since.'];
const kit={shovel:'spade',pickaxe:'hammer',drill:'cooler',grapple:'cable',jet:'twin',oxygen:'mask'} as const;

export function moraUI(stage:HTMLElement,current:()=>Game,pause:()=>void,resume:()=>void){
  const button=document.createElement('button'),hud=document.createElement('div'),dialog=document.createElement('dialog');
  button.id='mora-talk';hud.id='purse';dialog.id='mora';
  dialog.setAttribute('aria-label','Mora’s shop');
  hud.hidden=button.hidden=true;
  dialog.innerHTML='<div class="mora-heading"><strong>Mora the Crooked</strong><b></b><button>Close</button></div><p></p><section></section><output role="status"></output><button class="buy"></button>';
  stage.append(button,hud,dialog);
  const close=dialog.querySelector('button')!,buy=dialog.querySelector<HTMLButtonElement>('.buy')!;
  const info=dialog.querySelector('output')!;
  let selected=0;
  const rows=wares.map((w,i)=>{
    const row=document.createElement('button');
    row.innerHTML='<span>'+w.name+'</span><b>'+w.cost+' G</b>';
    row.onclick=()=>select(i);
    dialog.querySelector('section')!.append(row);return row;
  });
  function select(index:number){
    selected=(index+rows.length)%rows.length;
    const g=current(),p=g.expedition!.purse,w=wares[selected];
    const reason=p.restriction(g,w);
    rows.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    info.textContent=w.help+(w.seconds?' · '+w.seconds+'s':'');
    buy.disabled=!!reason;
    buy.textContent=reason || 'Buy & drink · '+w.cost+' gold';
    rows[selected].focus({preventScroll:true});
  }
  close.onclick=()=>dialog.close();
  dialog.onclose=resume;
  buy.onclick=()=>{
    const g=current();
    if(g.expedition!.purse.buy(g,selected)){
      g.expedition!.notice=wares[selected].name+' · '+wares[selected].help;
      dialog.close();
    }
  };
  function open(){
    const g=current(),p=g.expedition?.purse,near=p?.near(g);
    if(!near || !p || dialog.open)return false;
    pause();
    dialog.querySelector('p')!.textContent='“'+quips[stalls.indexOf(near)]+'”';
    dialog.querySelector('b')!.textContent=p.coins+' gold';
    dialog.showModal();select(0);return true;
  }
  button.onclick=open;
  const badges=Object.entries(kit).map(([name,id])=>{
    const slot=stage.querySelector<HTMLElement>(name==='jet'?'#fuel':name==='oxygen'?'#oxygen':'[data-tool="'+name+'"]')!;
    const icon=pixels(enhancements[id]);icon.className='better-tool';
    const title=chambers.find(c=>c.id===id)!.label;
    return {slot,id,icon,title};
  });
  let prior:Game|undefined,revision=-1;
  function update(pad:boolean,blocked:boolean){
    const g=current(),e=g.expedition,p=e?.purse;
    if(g!==prior || revision!==e?.revision){
      for(const {slot,id,icon,title} of badges){
        const improved=!!e?.relics.has(id);
        if(improved && !slot.contains(icon)){
          slot.append(icon);slot.title=title;
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
            icon.animate([{transform:'scale(1.7)',filter:'brightness(3)'},{transform:'scale(1)'}],{duration:540});
        }else if(!improved && slot.contains(icon)){icon.remove();slot.removeAttribute('title');}
        slot.classList.toggle('improved',improved);
      }
      revision=e?.revision ?? -1;prior=g;
    }
    hud.hidden=!p || blocked || (!p.taken.size && !p.active && !p.lock && !p.lost && !p.coins);
    button.hidden=blocked || !p?.near(g);
    const action=pad?'↑  Trade with Mora':'Trade with Mora  ↑';
    if(!button.hidden && button.textContent!==action)button.textContent=action;
    if(!p || hud.hidden)return;
    const effect=wares.find(w=>w.id===p.active);
    const text='◆ '+p.coins+' G'+(p.lock?' · Cooling '+Math.ceil(p.lock)+'s':p.bonus?' · ♥ +'+p.bonus:
      effect?' · '+effect.name+' '+Math.ceil(p.remaining)+'s':'')+(p.hiccup?' · Hic!':'')+
      (p.lost?' · Pack '+p.lost.coins+' G':'');
    if(hud.textContent!==text)hud.textContent=text;
  }
  const stride=()=>rows[0].offsetTop===rows[1].offsetTop ? 2 : 1;
  return {dialog,open,update,
    rewardSlot(id:string){return badges.find(b=>b.id===id)?.slot;},
    pad(press:number){
      if(press&(Pad.menu|Pad.crouch))dialog.close();
      else if(press&Pad.jump)buy.click();
      else if(press&Pad.down)select(selected+stride());
      else if(press&Pad.up)select(selected-stride());
      else if(press&Pad.right)select(selected+1);
      else if(press&Pad.left)select(selected-1);
    },
    key(ev:KeyboardEvent){
      if(ev.code==='Tab')return;
      ev.preventDefault();
      if(ev.repeat)return;
      if(ev.code==='Escape')dialog.close();
      if(['ArrowDown','KeyS'].includes(ev.code))select(selected+stride());
      if(['ArrowUp','KeyW'].includes(ev.code))select(selected-stride());
      if(['ArrowRight','KeyD'].includes(ev.code))select(selected+1);
      if(['ArrowLeft','KeyA'].includes(ev.code))select(selected-1);
      if(ev.code==='Enter'||ev.code==='Space'){if(document.activeElement===close)dialog.close();else buy.click();}
    }
  };
}
