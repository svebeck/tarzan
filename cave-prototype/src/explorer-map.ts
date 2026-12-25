import type {Game} from './game.ts';
import {Pad} from './controller.ts';
import {camps,arenas,treasures,mapMarsh,mapLava,mapWater,mapAir,mapMud} from './exploration.ts';
import {Material as M} from './generator.ts';
import {glowcaps} from './deep-materials.ts';
import {portals,safeLanding,socketFor} from './relic-portals.ts';
import {treasurePixels} from './exploration-art.ts';
import {chambers,stalls} from './forgotten-depths.ts';
import {backpack,enhancements} from './depths-art.ts';
import {depth} from './world-depth.ts';
import {finds} from './underworld.ts';
import {locationAt} from './open-world.ts';
import {upgrades} from './upgrades.ts';
import {pixels} from './pixel-sheet.ts';
import {palette as inks} from './pixel-palette.ts';
import {center,floor,runePixels,tombRunes} from './tomb.ts';
import {seals} from './royal-seals.ts';
import './explorer-map.css';

const glowcap=245;
// Use the very same swatches to paint the survey and the legend.
const materials:[number,string,string][]=[
  [M.Stone,'Stone','#79657d'],[M.Bedrock,'Bedrock','#46384f'],[M.Foundation,'Masonry','#9c849b'],
  [M.Obsidian,'Obsidian','#54247a'],[M.Tungsten,'Tungsten','#21b6a4'],
  [M.Dirt,'Dirt','#995338'],[M.Clay,'Clay','#db7c48'],[M.Sand,'Sand','#f4c578'],
  [M.Gravel,'Gravel','#afa494'],[M.OilShale,'Oil shale','#41398a'],
  [M.Wood,'Wood','#bd904e'],[M.Grass,'Grass','#8dbc41'],[glowcap,'Glowcaps','#74ffbf'],
  [M.Crystal,'Crystal','#cb8aff'],[M.Glass,'Glass','#a4f6db'],[M.Snow,'Snow','#eff7ff'],
  [M.Ice,'Ice','#78e5ff'],[mapWater,'Water','#257ab2'],[mapMud,'Mud','#845a33'],
  [mapMarsh,'Swamp','#246851'],[mapLava,'Lava','#ff5521']
];
const palette:string[]=[];
palette[0]='#100b1b';palette[mapAir]='#302239';
for(const [id,,color] of materials)palette[id]=color;

export function explorerMap(stage:HTMLElement,onClose:()=>void){
  const button=document.createElement('button');
  button.id='chart-button';button.hidden=true;button.textContent='Map';
  button.title='Exploration map';
  const dialog=document.createElement('dialog');
  dialog.id='explorer-map';
  dialog.setAttribute('aria-label','Field journal');
  dialog.innerHTML=`<header><strong>FIELD JOURNAL</strong><span></span><button data-act="close">Close</button></header>
    <canvas aria-label="Explored terrain"></canvas>
    <section class="royal-journal"><strong></strong><div></div><output></output></section>
    <div class="chart-key"><b></b> You　 ▲ Camp　 ◆ Find　 ♛ Boss　 ◎ Portal　 × Pin　 <span></span></div>
    <section id="equipment" aria-label="Equipment and portal artifacts" hidden></section>
    <section id="material-legend" aria-label="Material legend" hidden></section>
    <footer><button data-act="out">−</button><button data-act="in">+</button>
    <button data-act="pin">Pin</button><button data-act="home">Center</button>
    <button data-act="gear" aria-controls="equipment" aria-pressed="false">Gear</button>
    <button data-act="legend" aria-controls="material-legend" aria-pressed="false" aria-keyshortcuts="L">Materials</button>
    <small></small></footer>`;
  stage.append(button,dialog);
  const canvas=dialog.querySelector('canvas')!,ctx=canvas.getContext('2d')!;
  const land=document.createElement('canvas'),ink=land.getContext('2d')!;
  const pack=pixels(backpack);
  const journal=dialog.querySelector<HTMLElement>('.royal-journal')!;
  const legend=dialog.querySelector<HTMLElement>('#material-legend')!;
  const toggle=dialog.querySelector<HTMLButtonElement>('[data-act=legend]')!;
  for(const [,name,color] of materials){
    const swatch=document.createElement('span');
    swatch.style.setProperty('--swatch',color);
    swatch.textContent=name;
    legend.append(swatch);
  }
  const gear=dialog.querySelector<HTMLElement>('#equipment')!,gearToggle=dialog.querySelector<HTMLButtonElement>('[data-act=gear]')!;
  function showGear(show:boolean){
    gear.hidden=!show;gearToggle.setAttribute('aria-pressed',String(show));
    if(show)gear.scrollTop=0;
    dialog.classList.toggle('show-equipment',show);
  }
  function showLegend(show:boolean){
    if(show)showGear(false);
    legend.hidden=!show;
    toggle.setAttribute('aria-pressed',String(show));
    dialog.classList.toggle('show-materials',show);
  }
  const route=journal.querySelector('output')!;
  let selected=-1;
  const badges=seals.map((seal,i)=>{
    const badge=document.createElement('button');
    const emblem=pixels(seal.rows);
    badge.style.setProperty('--seal-ink',inks[seal.ink]);
    badge.append(emblem,seal.region);
    badge.onclick=()=>inspect(i);
    journal.querySelector('div')!.append(badge);
    return badge;
  });
  function inspect(i:number){
    if(!legend.hidden){showLegend(false);draw();}
    selected=i;
    const e=game.expedition!,s=seals[i];
    for(const [j,badge] of badges.entries())badge.setAttribute('aria-pressed',String(i===j));
    const fitted=e.socketed.has(s.id);
    route.textContent=e.won.has(s.id) ? s.name+' seal · '+(fitted ? 'Installed in the Royal Vault' :
      game.keyDoor?.unlocked ? 'Collected' : 'Bring it to the Royal Vault below the castle.') : s.route;
  }
  let game:Game,hero:HTMLCanvasElement,cx=0,cy=0,zoom=4,drag:number|undefined,lastX=0,lastY=0;
  function home(){
    const p=game.player.translation();cx=p.x;cy=p.y;draw();
  }
  function draw(){
    const {width:w,height:h}=game.cave,e=game.expedition!;
    cx=Math.min(w,Math.max(0,cx));cy=Math.min(h,Math.max(0,cy));
    canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight;
    const x0=canvas.width/2,y0=canvas.height/2;
    ctx.imageSmoothingEnabled=false;
    ctx.fillStyle=palette[0];ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#372537';
    const spacing=zoom*Math.max(5,Math.round(60/zoom));
    for(let i=(x0-cx*zoom)%spacing;i<canvas.width;i+=spacing)
      for(let j=(y0+cy*zoom)%spacing;j<canvas.height;j+=spacing)ctx.fillRect(i,j,2,2);
    ctx.drawImage(land,Math.round(x0-cx*zoom),Math.round(y0-(h-cy)*zoom),w*zoom,h*zoom);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 17px monospace';
    const mark=(x:number,y:number,glyph:string,color:string,known=false)=>{
      if(!known && !e.chart[Math.floor(x)+w*Math.floor(y)])return;
      const X=x0+(x-cx)*zoom,Y=y0+(cy-y)*zoom;
      ctx.strokeStyle='#140c18';ctx.lineWidth=3;ctx.strokeText(glyph,X,Y);
      ctx.fillStyle=color;ctx.fillText(glyph,X,Y);
    };
    for(const l of game.ladders)mark(l.x,l.top,'≡','#e5bc7b');
    for(const [i,c] of camps.entries())mark(c.x,c.y+.5,'▲',e.visited.has(i)?'#ff9638':'#ffe6b4');
    const notes:string[]=[];
    const landmark=(x:number,y:number,glyph:string,color:string,label:string)=>{
      if(!e.chart[Math.floor(x)+w*Math.floor(y)])return;
      mark(x,y,glyph,color);
      if(Math.hypot(cx-x,cy-y)<2)notes.push(label);
    };
    for(const {track} of game.cars){
      if(track.kind==='crumble')continue;
      for(const y of track.stops)
        landmark(track.x+(y===track.stops.at(-1)?track.dx:0),y,'↕','#ffbc70',track.kind==='chain'?'Lift':'Moving platform');
    }
    for(const {x,y} of stalls)landmark(x,y,'✦','#ea90ff','Mora · Shop');
    for(const {entry:[x,y],name} of chambers)landmark(x,y,'Ω','#91ffcc',name);
    for(const a of arenas)if(!e.won.has(a.id) && (a.id!=='demon' || e.won.has('king')))mark(a.x,a.y+1,'♛','#ff846b');
    landmark(center,floor,'▤',e.tomb.opened?'#8af9be':'#ffce68',
      'Old King’s Tomb · '+(e.tomb.opened?'Open':e.tomb.fitted.size+'/3 runes fitted'));
    if(e.vaultSeen && game.keyDoor){
      const {x,y,unlocked}=game.keyDoor;
      mark(x,y+1,'▥',unlocked?'#8af9be':'#ffce68',true);
      if(Math.hypot(cx-x,cy-y-1)<2)notes.push('Royal Vault · '+(unlocked?'Open':e.socketed.size+'/'+seals.length+' seals fitted'));
    }
    for(const t of [...game.pickups.filter(p=>!game.owned.has(p.kind)),...treasures.filter(t=>e.available(t.id))]){
      const socket='id' in t ? portals.find(g=>g.relic.id===t.id) : undefined;
      mark(t.x,t.y,'◆','rows' in t ? t.color : socket?.color ?? '#ffdb52');
      if(e.chart[Math.floor(t.x)+w*Math.floor(t.y)] && Math.hypot(cx-t.x,cy-t.y)<3)
        notes.push('kind' in t?upgrades[t.kind].name:t.label.split(' · ')[0]);
    }
    for(const t of finds)if(e.relics.has(t.id)){
      mark(t.x,t.y+depth,'✓','#a8df89',true);
      if(Math.hypot(cx-t.x,cy-t.y-depth)<2)notes.push(t.label+(e.installed.has(t.id)?' · Installed':' · Found'));
    }
    for(const {door} of e.shortcuts)mark(door.x,door.y+1,'▥',door.unlocked?'#8af9be':'#ffce68');
    for(const gate of portals){
      const {from,to,color,relic}=gate;
      // A surveyed arch can be found again, but seeing it through a
      // doorway never counts as a visit for two-way travel.
      if(!e.discovered.has(from.id) && !e.chart[from.x+(from.y+1)*w])continue;
      const active=e.linked(gate);
      const ready=!from.returnOnly && e.relics.has(relic.id) && !e.installed.has(relic.id);
      if(Math.hypot(cx-from.x,cy-from.y-1)<2){
        const state=ready ? 'Install '+relic.label :
          !e.installed.has(relic.id) ? (from.returnOnly ? 'Power from the other side' : 'Needs '+relic.label) :
          !e.discovered.has(from.id) ? 'Visit this arch' : !active ? 'Find other end' :
          safeLanding(game,to) ? 'Linked' : 'Blocked';
        const hidden=e.unknownReturn(gate);
        notes.unshift(from.name+' ↔ '+(hidden?'???':to.name)+' · '+state);
        if(active && !hidden){
          ctx.save();ctx.globalAlpha=.6;ctx.strokeStyle=color;ctx.lineWidth=2;
          ctx.beginPath();ctx.moveTo(x0+(from.x-cx)*zoom,y0+(cy-from.y-1)*zoom);
          ctx.lineTo(x0+(to.x-cx)*zoom,y0+(cy-to.y-1)*zoom);ctx.stroke();ctx.restore();
        }
      }
      mark(from.x,from.y+1,active?'◎':ready?'◉':'○',color,true);
    }
    for(const pin of e.pins)mark(pin.x,pin.y,'×','#ed9afd',true);
    const lost=e.purse.lost;
    if(lost){
      // Point toward distant packs even before their part of the map is revealed.
      const dx=(lost.x-cx)*zoom,dy=(cy-lost.y-.5)*zoom;
      const scale=Math.max(1,Math.abs(dx)/(x0-20),Math.abs(dy)/(y0-20));
      const x=Math.round(x0+dx/scale),y=Math.round(y0+dy/scale);
      ctx.save();
      ctx.shadowColor='#ffc949';ctx.shadowBlur=6;
      ctx.drawImage(pack,x-16,y-15,32,30);
      ctx.restore();
      if(Math.hypot(dx,dy)<35)notes.unshift('Lost backpack · '+lost.coins+' gold');
    }
    const p=game.player.translation();
    ctx.fillStyle='#ffebae';
    for(const d of [-11,8]){ctx.fillRect(x0+d,y0,4,1);ctx.fillRect(x0,y0+d,1,4);}
    // Keep the hero legible at survey scale and place the boots on the floor up close.
    const size=Math.max(32,zoom*2);
    ctx.save();
    ctx.shadowColor='#7effed';
    ctx.shadowBlur=5;
    ctx.drawImage(hero,Math.round(x0+(p.x-cx)*zoom-size/2),Math.round(y0+(cy-p.y)*zoom-size/2),size,size);
    ctx.restore();
    const col=Math.floor(cx),row=Math.floor(cy);
    const explored=col<w && row<h ? e.chart[col+w*row] : 0;
    const cell=explored===mapAir && isGlowcap(col,row) ? glowcap : explored;
    const name=legend.hidden ? undefined : materials.find(([id])=>id===cell)?.[1];
    dialog.querySelector('header span')!.textContent=name ?? notes[0] ?? (explored ? locationAt(game.surface!,cx,cy) : 'Uncharted')+' · '+col+' m';
  }
  function isGlowcap(x:number,y:number){
    const {chart}=game.expedition!,w=game.cave.width;
    const floor=chart[x+(y-1)*w];
    return !!floor && floor<mapWater && glowcaps.some(([u,v])=>u===x && v===y);
  }
  function action(name:string){
    if(name==='close'){dialog.close();return;}
    if(name==='home'){home();return;}
    if(name==='gear'){showLegend(false);showGear(gear.hidden);}
    if(name==='legend')showLegend(legend.hidden);
    if(name==='in')zoom=Math.min(24,zoom*2);
    if(name==='out')zoom=Math.max(1,Math.floor(zoom/2));
    if(name==='pin'){
      const e=game.expedition!,i=e.pins.findIndex(p=>Math.hypot(p.x-cx,p.y-cy)<Math.max(1,9/zoom));
      if(i<0)e.pins.push({x:cx,y:cy});else e.pins.splice(i,1);
      e.revision++;
    }
    draw();
  }
  dialog.onclose=()=>{drag=undefined;onClose();};
  dialog.onclick=event=>{const act=(event.target as HTMLElement).dataset.act;if(act)action(act);};
  canvas.onpointerdown=ev=>{drag=ev.pointerId;canvas.setPointerCapture(drag);lastX=ev.clientX;lastY=ev.clientY;};
  canvas.onpointermove=ev=>{
    if(ev.pointerId!==drag)return;
    cx+=(lastX-ev.clientX)/zoom;cy+=(ev.clientY-lastY)/zoom;
    lastX=ev.clientX;lastY=ev.clientY;draw();
  };
  canvas.onlostpointercapture=()=>{drag=undefined;};
  canvas.onwheel=ev=>{ev.preventDefault();action(ev.deltaY>0?'out':'in');};
  window.addEventListener('resize',()=>{if(dialog.open)draw();});
  return {button,get open(){return dialog.open;},
    show(g:Game,pad:boolean,marker:HTMLCanvasElement){
      game=g;
      hero=marker;
      dialog.querySelector('.chart-key b')!.replaceChildren(hero);
      showGear(false);
      gear.replaceChildren();
      const {width,height}=g.cave,e=g.expedition!;
      for(const find of finds){
        if(!e.relics.has(find.id))continue;
        const gate=socketFor(find.id);
        if(!gate)continue;
        const row=document.createElement('span');
        row.style.color=gate.color;
        const {from,to}=gate;
        const known=e.discovered.has(to.id) && e.discovered.has(from.id);
        const route=known || !to.shortcut ? from.name+' ↔ '+to.name : from.name;
        row.append(pixels(treasurePixels(find)),find.label+(e.installed.has(find.id)?' · Installed · ':' → ')+route);
        gear.append(row);
      }
      for(const rune of tombRunes){
        const row=document.createElement('span');
        const acquired=e.relics.has(rune.id);
        const icon=pixels(runePixels(rune));
        if(!acquired)icon.style.opacity='.45';
        row.append(icon);
        row.style.color=acquired?rune.color:'';
        row.append(rune.name+' rune · '+(e.tomb.fitted.has(rune.id)?'Fitted':acquired?'Collected':rune.region));
        gear.append(row);
      }
      for(const c of chambers){
        if(c.id==='heart6' || c.id==='heart7')continue;
        const row=document.createElement('span'),owned=g.expedition!.relics.has(c.id);
        if(owned)row.append(pixels(enhancements[c.id]));
        row.append(owned ? c.label : '◇  Undiscovered');gear.append(row);
      }
      gearToggle.textContent=pad?'Gear (L3)':'Gear (G)';
      e.survey(g,g.player.translation());
      selected=-1;
      journal.querySelector('strong')!.textContent='Seals '+e.sealCount+'/'+seals.length;
      for(const [i,badge] of badges.entries()){
        const s=seals[i],owned=e.won.has(s.id);
        badge.classList.toggle('earned',owned);
        badge.classList.toggle('fitted',e.socketed.has(s.id));
        badge.setAttribute('aria-pressed','false');
        badge.title=s.name+' seal · '+(e.socketed.has(s.id)?'Installed':owned?'Collected':'Missing');
      }
      route.textContent=g.keyDoor?.unlocked ? 'Royal Vault open' :
        !e.tomb.opened && (e.chart[center+floor*width] || tombRunes.some(r=>e.relics.has(r.id))) ?
          'Old King’s Tomb · '+tombRunes.filter(r=>e.relics.has(r.id)).length+'/3 runes · See Gear for clues.' : e.fitting ? 'Fitting the seals into the vault door.' :
        e.sealCount===seals.length ? (g.hasKey ? 'Return to the vault beneath the castle.' : 'Find the vault key in the wizard’s gallery.') :
        (pad?'LT / RT':'Select a region or press 1–6')+' for a guardian clue.';
      dialog.querySelector('.chart-key span')!.textContent=e.findsCount+'/'+finds.length+' relics';
      land.width=width;land.height=height;
      for(let i=0;i<e.chart.length;i++){
        const cell=e.chart[i];if(!cell)continue;
        ink.fillStyle=cell===mapAir && Math.floor(i/width)>=game.surface![i%width] ? '#345266' : palette[cell];ink.fillRect(i%width,height-1-Math.floor(i/width),1,1);
      }
      for(const [x,y] of glowcaps)if(e.chart[x+y*width]===mapAir && isGlowcap(x,y)){
        ink.fillStyle=palette[glowcap];ink.fillRect(x,height-1-y,1,1);
      }
      toggle.textContent=pad?'Materials (X)':'Materials (L)';
      dialog.querySelector('small')!.textContent=pad?'Stick pan · LB/RB zoom · A pin · Y center · B close':'Drag or arrows · Scroll to zoom · P pin';
      dialog.showModal();home();
    },
    key(ev:KeyboardEvent){
      ev.preventDefault();
      if(!gear.hidden && gear.scrollHeight>gear.clientHeight && (ev.code==='ArrowUp' || ev.code==='ArrowDown')){
        gear.scrollTop+=ev.code==='ArrowDown' ? 36 : -36;
        return;
      }
      if(/^Digit[1-6]$/.test(ev.code)){inspect(Number(ev.code.slice(-1))-1);return;}
      const names:Record<string,string>={Escape:'close',KeyM:'close',KeyP:'pin',KeyL:'legend',KeyG:'gear',Home:'home',Equal:'in',Minus:'out'};
      if(names[ev.code]){if(!ev.repeat)action(names[ev.code]);return;}
      cx+=24/zoom*(Number(ev.code==='ArrowRight')-Number(ev.code==='ArrowLeft'));
      cy+=24/zoom*(Number(ev.code==='ArrowUp')-Number(ev.code==='ArrowDown'));draw();
    },
    pad(press:number,x:number,y:number){
      if(press&(Pad.map|Pad.menu|Pad.crouch))action('close');
      else if(press&Pad.roll)action('legend');
      else if(press&Pad.boots)action('gear');
      else if(press&Pad.use)inspect((selected+1)%seals.length);
      else if(press&Pad.jet)inspect((selected<0?seals.length-1:selected+seals.length-1)%seals.length);
      else if(press&Pad.jump)action('pin');
      else if(press&Pad.hints)home();
      else if(press&Pad.previous)action('out');
      else if(press&Pad.next)action('in');
      else if(!gear.hidden && y && gear.scrollHeight>gear.clientHeight)gear.scrollTop-=y*8;
      else if(x || y){cx+=x*4/zoom;cy+=y*4/zoom;draw();}
    }
  };
}
