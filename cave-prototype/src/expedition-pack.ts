import type {Game} from './game.ts';
import {Pad} from './controller.ts';
import {treasures} from './exploration.ts';
import {treasurePixels} from './exploration-art.ts';
import {chambers} from './forgotten-depths.ts';
import {surveyed} from './field-journal.ts';
import {socketFor} from './relic-portals.ts';
import {upgradesForSale} from './mora.ts';
import {isEquipment,upgrades,usesAmmo} from './upgrades.ts';
import {pickupPixels} from './pickup-pixels.ts';
import {pixels} from './pixel-sheet.ts';
import {coinPixels,packPixels} from './game-hud.ts';
import './expedition-pack.css';

export function expeditionPack(stage:HTMLElement,onClose:()=>void){
  const dialog=document.createElement('dialog');
  dialog.id='expedition-pack';
  dialog.setAttribute('aria-label','Expedition backpack');
  dialog.innerHTML=`<header><strong>BACKPACK</strong><span></span><button type="button" autofocus>Close</button></header>
    <div tabindex="0" aria-label="Equipment"></div>`;
  dialog.querySelector('strong')!.prepend(pixels(packPixels));
  const balance=dialog.querySelector('span')!,list=dialog.querySelector('div')!;
  const close=()=>dialog.close();
  dialog.querySelector('button')!.onclick=close;
  dialog.onclose=onClose;
  stage.append(dialog);

  function show(game:Game){
    const e=game.expedition!;
    balance.replaceChildren(pixels(coinPixels),String(e.purse.coins));
    list.replaceChildren();
    const groups=new Map<string,HTMLElement>();
    function item(group:string,name:string,icon?:readonly string[],note?:string){
      let section=groups.get(group);
      if(!section){
        section=document.createElement('section');
        const title=document.createElement('h3');
        title.textContent=group;
        section.append(title);
        groups.set(group,section);
      }
      const row=document.createElement('div'),label=document.createElement('span');
      label.textContent=name;
      if(icon)row.append(pixels(icon));
      if(note){
        const detail=document.createElement('small');
        detail.textContent=note;
        label.append(detail);
      }
      row.append(label);
      section.append(row);
    }
    for(const id of game.owned){
      const count=usesAmmo(id)?'  '+game.ammo[id]+'/'+game.maxAmmo[id]:'';
      item(isEquipment(id)?'Tools':'Abilities',upgrades[id].name+count,pickupPixels[id]);
    }
    for(const t of treasures){
      if(!e.relics.has(t.id) || t.id.startsWith('heart'))continue;
      if('icon' in t){
        const gate=socketFor(t.id);
        if(!gate)continue;
        const {from,to}=gate;
        const known=e.discovered.has(to.id) && e.discovered.has(from.id);
        const route=known || !to.shortcut ? from.name+' ↔ '+to.name : from.name;
        item('Portal artifacts',t.label,treasurePixels(t),(e.installed.has(t.id)?'Installed · ':'')+route);
      }else{
        const [name,note]=t.label.split(' · ');
        item('Gear & finds',name,treasurePixels(t),note);
      }
    }
    for(const t of upgradesForSale)if(e.purse.upgrades.has(t.id))item('Upgrades',t.name,undefined,t.help);
    for(const c of chambers)if(!c.id.startsWith('heart') && !e.relics.has(c.id) && surveyed(game,c.entry[0],c.entry[1]))
      item('Spotted on the map',c.label.split(' · ')[0],undefined,c.name);
    for(const name of ['Tools','Abilities','Gear & finds','Upgrades','Portal artifacts','Spotted on the map']){
      const group=groups.get(name);
      if(group)list.append(group);
    }
    dialog.showModal();
    list.scrollTop=0;
  }
  return {show,get open(){return dialog.open;},
    key(ev:KeyboardEvent){
      if(ev.code==='Tab' || ev.code==='Enter' || ev.code==='Space')return;
      ev.preventDefault();
      if(['Escape','KeyL','KeyM','KeyG'].includes(ev.code)){if(!ev.repeat)close();return;}
      if(ev.code==='ArrowUp' || ev.code==='ArrowDown')list.scrollTop+=ev.code==='ArrowDown'?44:-44;
    },
    pad(press:number,y:number){
      if(press&(Pad.map|Pad.menu|Pad.crouch|Pad.boots|Pad.hints))close();
      else if(y)list.scrollTop-=y*8;
    }
  };
}
