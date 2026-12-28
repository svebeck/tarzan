import type {Game} from './game.ts';
import {Pad} from './controller.ts';
import {camps,arenas,treasures,mapMarsh,mapLava,mapWater,mapAir,mapMud} from './exploration.ts';
import {Material as M} from './generator.ts';
import {mapGlowcap as glowcap,mapAcid,mapQuicksand,mapSpore,mapEye,mapShell,mapMaw} from './survey.ts';
import {glowcaps} from './deep-materials.ts';
import {portals,socketFor} from './relic-portals.ts';
import {treasurePixels} from './exploration-art.ts';
import {caches,chambers,stalls} from './forgotten-depths.ts';
import {stallStanding,upgradesForSale} from './mora.ts';
import {settlements} from './lost-settlements.ts';
import {bagPixels} from './mine-bags.ts';
import {backpack,chest,enhancements} from './depths-art.ts';
import {depth} from './world-depth.ts';
import {finds} from './underworld.ts';
import {locationAt} from './open-world.ts';
import {upgrades} from './upgrades.ts';
import {pixels} from './pixel-sheet.ts';
import {bandHeight,liftX,type Goldshaft} from './goldshaft.ts';
import {cavernRewards} from './mine-depths.ts';
import {center,floor} from './tomb.ts';
import {seals} from './royal-seals.ts';
import {archState,fieldJournal,knownArch,surveyed,type Page} from './field-journal.ts';
import './explorer-map.css';


// Use the very same swatches to paint the survey and the legend.
const materials:[number,string,string][]=[
  [M.Stone,'Stone','#79657d'],[M.Bedrock,'Bedrock','#46384f'],[M.Foundation,'Masonry','#9c849b'],
  [M.Obsidian,'Obsidian','#54247a'],[M.Tungsten,'Tungsten','#21b6a4'],
  [M.Dirt,'Dirt','#995338'],[M.Clay,'Clay','#db7c48'],[M.Sand,'Sand','#f4c578'],
  [M.Blaststone,'Blaststone','#ff5533'],[M.Granite,'Granite','#b37e78'],[M.DenseObsidian,'Dense obsidian','#862de0'],[M.Starstone,'Starstone','#ffcb50'],[M.Uraninite,'Uraninite','#d6fa40'],
  [M.Gravel,'Gravel','#afa494'],[M.OilShale,'Oil shale','#41398a'],
  [M.Wood,'Wood','#bd904e'],[M.Grass,'Grass','#8dbc41'],[glowcap,'Glowcaps','#74ffbf'],
  [M.Crystal,'Crystal','#cb8aff'],[M.Glass,'Glass','#a4f6db'],[M.Snow,'Snow','#eff7ff'],
  [M.Ice,'Ice','#78e5ff'],[mapWater,'Water','#257ab2'],[mapMud,'Mud','#845a33'],
  [mapMarsh,'Swamp','#246851'],[mapLava,'Lava','#ff5521'],
  [mapSpore,'Toxic spores','#fa80ff'],[mapAcid,'Acid','#baff32'],[mapQuicksand,'Quicksand','#cc7125'],
  [mapEye,'Watching seam','#ff4388'],[mapShell,'Choir shell','#64ffe4'],[mapMaw,'Ceiling maw','#ff725a']
];
const palette:string[]=[];
palette[0]='#100b1b';palette[mapAir]='#302239';
for(const [id,,color] of materials)palette[id]=color;

// Fixed screen pixels keep the lift symbols readable even at one pixel per metre.
function liftBadge(connected:boolean){
  const badge=document.createElement('canvas');
  badge.width=badge.height=22;
  const pen=badge.getContext('2d')!;
  pen.fillStyle='#100b1b';pen.fillRect(0,0,22,22);
  pen.fillStyle=connected?'#74ffcf':'#ffc557';pen.fillRect(2,2,18,18);
  pen.fillStyle='#100b1b';
  const rows=connected ?
    ['..#..','.###.','#####','.....','#####','.###.','..#..'] :
    ['.....','..#..','..#..','#####','..#..','..#..','.....'];
  rows.forEach((row,y)=>[...row].forEach((cell,x)=>{
    if(cell==='#')pen.fillRect(6+x*2,4+y*2,2,2);
  }));
  return badge;
}

export function explorerMap(stage:HTMLElement,onClose:()=>void){
  const button=document.createElement('button');
  button.id='chart-button';button.hidden=true;button.textContent='Map';
  button.title='Exploration map';
  const dialog=document.createElement('dialog');
  dialog.id='explorer-map';
  dialog.setAttribute('aria-label','Field journal');
  dialog.innerHTML=`<header><strong>FIELD JOURNAL</strong><span></span><button data-act="close">Close</button></header>
    <canvas aria-label="Explored terrain"></canvas>
    <section class="royal-journal" aria-label="Expedition progress">
      <div class="pages"></div><div class="badges"></div><output></output>
    </section>
    <div class="chart-key"><b></b> You　 <span class="world-key">▲ Camp　 ◆ Find　 ♛ Boss　 ◎ Portal　 × Pin　 <span></span></span><span class="mine-key"><span>⌂ Lodge</span><em> Lift</em><em> Install</em><span class="victory-key"> Guardian defeated</span><span>✦ Torch</span><span class="ore-key" hidden>✧ Ore</span><span>× Pin</span></span></div>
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
  const pack=pixels(backpack),pouch=pixels(bagPixels);
  const online=liftBadge(true),offline=liftBadge(false);
  const loot=pixels(chest),victory=pixels([
    'kkkkkkkkkkk','kyyyyyyyyyk','kGqqqqqqqGk','kGqqqqqwwGk',
    'kGqqqqwwqGk','kGwwqwwqqGk','kGqwwwqqqGk','kGqqwqqqqGk',
    'kGqqqqqqqGk','.kGGGGGGGk.','..kkGGGkk..','....kkk....'
  ]);
  dialog.querySelector('.victory-key')!.prepend(victory);
  const liftKeys=dialog.querySelectorAll('.mine-key em');
  liftKeys[0].prepend(online);liftKeys[1].prepend(offline);
  const mineBands=new Map<number,HTMLCanvasElement>();
  const journal=dialog.querySelector<HTMLElement>('.royal-journal')!;
  const legend=dialog.querySelector<HTMLElement>('#material-legend')!;
  const toggle=dialog.querySelector<HTMLButtonElement>('[data-act=legend]')!;
  const outsideMine:number[]=[mapMud,mapMarsh];
  for(const [id,name,color] of materials){
    const swatch=document.createElement('span');
    if(id===M.Granite || id===M.DenseObsidian || id===M.Starstone || id===M.Uraninite || id===mapSpore || id===mapAcid || id===mapQuicksand || id===mapEye || id===mapShell || id===mapMaw)swatch.className='mine-only';
    if(outsideMine.includes(id))swatch.className='world-only';
    swatch.style.setProperty('--swatch',color);
    swatch.textContent=name;
    legend.append(swatch);
  }
  const gear=dialog.querySelector<HTMLElement>('#equipment')!,gearToggle=dialog.querySelector<HTMLButtonElement>('[data-act=gear]')!;
  let sites:ReturnType<Goldshaft['cavernLog']>=[],siteIndex=-1;
  function focusSite(i:number){
    const mine=game.goldshaft,site=sites[i];
    if(!mine || !site)return;
    if(siteIndex>=0)gear.children[siteIndex+1].setAttribute('aria-pressed','false');
    siteIndex=i;
    const row=gear.children[i+1];
    row.setAttribute('aria-pressed','true');
    row.scrollIntoView({block:'nearest'});
    cx=site.x;cy=mine.surface-site.depth+.5;
    draw();
  }
  function listCaverns(mine:Goldshaft,pad:boolean){
    sites=mine.cavernLog();siteIndex=-1;
    const summary=document.createElement('div');
    summary.textContent=sites.length ? mine.discoveries.size+'/'+Object.keys(cavernRewards).length+
      ' upgrades · '+(pad?'LT / RT to locate':'Select a cavern to locate it') :
      'Explore side tunnels to find permanent upgrades.';
    gear.append(summary);
    if(mine.trade.active)summary.textContent='Contract · '+mine.trade.objective;
    for(const [i,site] of sites.entries()){
      const row=document.createElement('button'),title=document.createElement('strong');
      title.textContent=site.name+' · '+site.depth+' m';
      row.classList.toggle('claimed',site.claimed);
      row.setAttribute('aria-pressed','false');
      const state=site.claimed ? (site.kind in cavernRewards ? '✓ Collected' : '✓ Restored') : site.cache ? 'Chest found' : 'Explore';
      row.append(title,('contract' in site ? 'Contract' : state)+' · '+site.reward);
      row.onclick=()=>focusSite(i);
      gear.append(row);
    }
  }
  function cycleSite(step:number){
    if(sites.length)focusSite(siteIndex<0 ? (step>0 ? 0 : sites.length-1) : (siteIndex+step+sites.length)%sites.length);
  }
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
  const pageBar=journal.querySelector<HTMLElement>('.pages')!;
  const badges=journal.querySelector<HTMLElement>('.badges')!;
  let pages:Page[]=[],page=0,selected=-1,end=0;
  function showPage(index:number){
    showGear(false);showLegend(false);
    page=index;selected=-1;end=0;
    const {entries,summary}=pages[page];
    for(const [i,b] of Array.from(pageBar.children).entries())b.setAttribute('aria-pressed',String(i===page));
    badges.replaceChildren(...entries.map((entry,i)=>{
      const badge=document.createElement('button'),{icon}=entry;
      badge.style.setProperty('--seal-ink',entry.color);
      badge.append(icon ? pixels('route' in icon?icon.rows:treasurePixels(icon)) : '?',entry.label);
      badge.classList.toggle('earned',entry.earned);
      badge.classList.toggle('fitted',entry.fitted);
      if(entry.unclaimed)badge.setAttribute('aria-label',entry.label+' · Collect '+entry.unclaimed);
      badge.setAttribute('aria-pressed','false');
      badge.title=entry.leads[0].text;
      badge.onclick=()=>inspect(i);
      return badge;
    }));
    route.textContent=summary;
    if(dialog.open)home();
  }
  function inspect(i:number,side?:number){
    const entry=pages[page].entries[i];
    if(!entry)return;
    showLegend(false);showGear(false);
    end=side ?? (selected===i ? (end+1)%entry.leads.length : 0);
    selected=i;
    for(const [j,b] of Array.from(badges.children).entries())b.setAttribute('aria-pressed',String(i===j));
    const {text,focus}=entry.leads[end];
    route.textContent=text;
    const point=focus ?? game.player.translation();
    cx=point.x;cy=point.y;
    draw();
  }
  function browse(dir:number){
    const {entries}=pages[page];
    if(!entries.length)return;
    if(entries[selected]?.leads[end+dir]){inspect(selected,end+dir);return;}
    const i=selected<0 ? (dir>0?0:entries.length-1) : (selected+dir+entries.length)%entries.length;
    inspect(i,dir>0?0:entries[i].leads.length-1);
  }
  let game:Game,hero:HTMLCanvasElement,cx=0,cy=0,zoom=4,drag:number|undefined,lastX=0,lastY=0;
  let mineZoom=6,worldZoom=4;
  function home(){
    const p=game.player.translation();cx=p.x;cy=p.y;draw();
  }
  function drawMine(mine:Goldshaft,x0:number,y0:number){
    const w=game.cave.width,centerDepth=mine.surface-cy;
    const top=Math.max(-80,Math.floor(centerDepth-y0/zoom));
    const bottom=Math.min(mine.best+13,Math.ceil(centerDepth+y0/zoom));
    const screenY=(d:number)=>Math.round(y0+(d-centerDepth)*zoom);
    // Only rasterize the bands in view. The map can extend far beyond the
    // current physics window, including stops thousands of metres apart.
    for(let b=Math.floor(top/bandHeight);b<=Math.floor(bottom/bandHeight);b++){
      if(!mine.chart.has(b) && !mine.cuts.has(b))continue;
      let tile=mineBands.get(b);
      if(!tile){
        tile=document.createElement('canvas');
        tile.width=w;tile.height=bandHeight;
        const pen=tile.getContext('2d')!;
        for(let row=0;row<bandHeight;row++)for(let x=0;x<w;x++){
          const d=b*bandHeight+row,cell=mine.mapped(x,d);
          if(!cell)continue;
          pen.fillStyle=d<0 && cell===mapAir ? '#345266' : palette[cell];
          pen.fillRect(x,row,1,1);
        }
        mineBands.set(b,tile);
      }
      ctx.drawImage(tile,Math.round(x0-cx*zoom),screenY(b*bandHeight),w*zoom,bandHeight*zoom);
    }
    ctx.save();
    ctx.textBaseline='middle';ctx.lineWidth=3;ctx.strokeStyle='#100b1b';
    const label=(x:number,y:number,text:string,color:string)=>{
      ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);
    };
    ctx.font='bold 12px monospace';ctx.textAlign='left';
    const interval=zoom>=4 ? 10 : zoom>=2 ? 25 : 50;
    for(let d=Math.max(0,Math.ceil(top/interval)*interval);d<=bottom;d+=interval){
      label(8,screenY(d),d+' m','#d6ae88');
    }
    const screenX=(x:number)=>Math.round(x0+(x-cx)*zoom);
    const mark=(x:number,d:number,text:string,color:string)=>label(screenX(x),screenY(d),text,color);
    ctx.textAlign='center';
    label(screenX(97),screenY(-1)-24,'⌂ Lodge','#ffcb69');
    const x=screenX(liftX),start=screenY(-1);
    if(mine.lineDepth){
      ctx.fillStyle='#100b1b';ctx.fillRect(x-3,start,7,mine.lineDepth*zoom);
      ctx.fillStyle='#74ffcf';ctx.fillRect(x-1,start,3,mine.lineDepth*zoom);
    }
    const p=game.player.translation(),heroX=screenX(p.x),heroY=screenY(mine.surface-p.y);
    for(const site of sites){
      const x=screenX(site.x),y=screenY(site.depth-.5);
      if(y<0 || y>canvas.height || x<0 || x>canvas.width)continue;
      if(Math.abs(x-heroX)<18 && Math.abs(y-heroY)<26)continue;
      if('contract' in site)label(x,y,'!','#ffcb69');
      else if(site.cache && !site.claimed)ctx.drawImage(loot,x-12,y-8,24,16);
      else if(zoom>=3 || !gear.hidden){
        ctx.font='bold 16px monospace';
        label(x,y,site.claimed?'✓':'◇',site.claimed?'#74ffcf':'#ffce68');
      }
    }
    for(const ore of mine.scannedOre(p)){
      const x=screenX(ore.x),y=screenY(ore.d);
      ctx.fillStyle='#653624';ctx.fillRect(x-1,y-1,3,3);
      ctx.fillStyle='#ffe688';ctx.fillRect(x-1,y,3,1);ctx.fillRect(x,y-1,1,3);
    }
    const victories=[...mine.victories(top+1,bottom+1)];
    ctx.font='bold 14px monospace';
    const landing=(d:number,active:boolean)=>{
      const x=screenX(mine.landingX(d)),y=screenY(d-1);
      const shaft=screenX(liftX);
      if(active && x!==shaft){
        ctx.fillStyle='#100b1b';ctx.fillRect(shaft,y-3,x-shaft,7);
        ctx.fillStyle='#74ffcf';ctx.fillRect(shaft,y-1,x-shaft,3);
      }
      if(x<0 || x>=canvas.width || y<0 || y>=canvas.height)return;
      const text=d+' m'+(active?'':' · '+mine.stopPrice(d)+' G');
      const width=Math.ceil(ctx.measureText(text).width)+34;
      const color=active?'#74ffcf':'#ffc557';
      // Point back to the exact stop, leaving the shaft and player unobscured.
      const badgeY=Math.max(11,Math.min(canvas.height-11,y));
      const near=Math.abs(badgeY-heroY)<32 && Math.abs(heroX-x)<width+36;
      const rightFits=x+width+22<=canvas.width;
      const leftFits=x-width-22>=0;
      const room=victories.find(t=>Math.abs(t.depth-d)*zoom<25);
      const right=!leftFits || (rightFits && (room ? room.side<0 : !(near && heroX>x)));
      const gap=near && (right?heroX-x:x-heroX)>0 ? Math.max(22,Math.abs(heroX-x)+19) : 22;
      const left=right?Math.min(canvas.width-width,x+gap):Math.max(0,x-gap-width);
      const icon=right?left:left+width-22;
      ctx.fillStyle='#100b1b';ctx.fillRect(x-6,y-6,13,13);
      ctx.fillRect(x,y-3,icon+11-x,7);
      ctx.fillStyle=color;ctx.fillRect(x-4,y-4,9,9);
      ctx.fillRect(x,y-1,icon+11-x,3);
      ctx.fillStyle='#100b1b';ctx.fillRect(left,badgeY-11,width,22);
      ctx.drawImage(active?online:offline,icon,badgeY-11);
      ctx.fillStyle=color;ctx.textAlign='left';
      ctx.fillText(text,left+(right?25:8),badgeY+1);
    };
    if(mine.lineDepth)landing(0,true);
    for(const d of mine.stopsBetween(top+1,bottom+1)){
      const active=mine.stations.has(d);
      if(!active && !mine.mapped(Math.floor(mine.landingX(d)),d-1))continue;
      landing(d,active);
    }
    ctx.font='bold 18px monospace';ctx.textAlign='center';
    for(const t of game.torches.placed)mark(t.x,mine.surface-mine.offset-t.y,'✦','#ffac45');
    for(const pin of mine.pins)mark(pin.x,mine.surface-mine.offset-pin.y,'×','#ed9afd');
    for(const t of victories){
      const px=screenX(t.x),y=screenY(t.depth-1);
      if(px<0 || px>canvas.width)continue;
      const near=Math.abs(y-heroY)<32 && Math.abs(px-heroX)<32;
      const width=t.gold?52:24;
      const anchor=near ? heroX+t.side*25 : px;
      const left=Math.max(0,Math.min(canvas.width-width,anchor-(t.side>0?12:width-12)));
      const icon=t.side>0?left:left+width-24;
      ctx.fillStyle='#100b1b';
      ctx.fillRect(left,y-12,width,24);
      ctx.drawImage(victory,icon+1,y-12,22,24);
      if(t.gold)ctx.drawImage(loot,t.side>0?left+23:left,y-10,30,20);
    }
    for(const bag of mine.bags){
      const x=screenX(bag.x),y=screenY(bag.depth-.5);
      if(x<0 || x>canvas.width || y<0 || y>canvas.height)continue;
      ctx.shadowColor='#ffbf38';ctx.shadowBlur=6;
      ctx.drawImage(pouch,x-12,y-12,24,24);
      ctx.shadowBlur=0;
      label(x,y-20,bag.gold+' G','#ffdb71');
    }
    ctx.restore();
    const d=mine.depth(cy),cell=mine.mapped(Math.floor(cx),mine.surface-1-Math.floor(cy));
    const material=legend.hidden ? undefined : materials.find(([id])=>id===cell)?.[1];
    const site=sites.find(s=>Math.abs(s.depth-d)<=2 && Math.abs(s.x-cx)<3);
    const area=material ?? site?.name ?? (!cell ? 'Uncharted' : !d ? 'Surface' : mine.title(d));
    dialog.querySelector('header span')!.textContent=area+' · '+d+' m · Best '+mine.best+' m';
  }
  function draw(){
    const {width:w,height:h}=game.cave,mine=game.goldshaft;
    cx=Math.min(mine ? w-1 : w,Math.max(0,cx));
    cy=mine ? Math.min(mine.surface+80,Math.max(mine.surface-mine.best-12,cy)) : Math.min(h,Math.max(0,cy));
    canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight;
    const x0=canvas.width/2,y0=canvas.height/2;
    ctx.imageSmoothingEnabled=false;
    ctx.fillStyle=palette[0];ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#372537';
    const spacing=zoom*Math.max(5,Math.round(60/zoom));
    for(let i=(x0-cx*zoom)%spacing;i<canvas.width;i+=spacing)
      for(let j=(y0+cy*zoom)%spacing;j<canvas.height;j+=spacing)ctx.fillRect(i,j,2,2);
    if(mine)drawMine(mine,x0,y0);
    else drawWorld(x0,y0);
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
  }
  function drawWorld(x0:number,y0:number){
    const {width:w,height:h}=game.cave,e=game.expedition!;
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
    for(const stall of stalls)if(stallStanding(game,stall))landmark(stall.x,stall.y,'✦','#ea90ff','Mora · Shop');
    if(e.purse.upgrades.has('lens')){
      for(const [id,x,y,amount] of caches)if(!e.purse.taken.has(id))
        landmark(x,y,'G','#ffca53',amount+' gold');
    }
    for(const {entry:[x,y],name} of chambers)landmark(x,y,'Ω','#91ffcc',name);
    for(const {entry:[x,y],name} of settlements)landmark(x,y,'Ω','#91ffcc',name);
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
      if(!knownArch(game,gate))continue;
      const active=e.linked(gate);
      const ready=!from.returnOnly && e.relics.has(relic.id) && !e.installed.has(relic.id);
      if(Math.hypot(cx-from.x,cy-from.y-1)<2){
        const {hidden,label}=archState(game,gate);
        notes.unshift(from.name+' ↔ '+(hidden?'???':to.name)+' · '+label);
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
      const pins=game.goldshaft?.pins ?? game.expedition!.pins,y=cy-(game.goldshaft?.offset ?? 0);
      const i=pins.findIndex(p=>Math.hypot(p.x-cx,p.y-y)<Math.max(1,9/zoom));
      if(i<0)pins.push({x:cx,y});else pins.splice(i,1);
      if(game.expedition)game.expedition.revision++;
    }
    draw();
  }
  dialog.onclose=()=>{
    drag=undefined;mineBands.clear();
    if(game.goldshaft)mineZoom=zoom;else worldZoom=zoom;
    onClose();
  };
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
    show(g:Game,pad:boolean,marker:HTMLCanvasElement,openGear=false){
      game=g;
      hero=marker;
      dialog.querySelector('.chart-key b')!.replaceChildren(hero);
      showGear(false);showLegend(false);
      gear.replaceChildren();
      const mine=g.goldshaft;
      zoom=mine ? mineZoom : worldZoom;
      dialog.classList.toggle('mine-map',!!mine);
      dialog.querySelector<HTMLElement>('.ore-key')!.hidden=!mine?.hasScanner;
      dialog.setAttribute('aria-label',mine?'Mine map':'Field journal');
      dialog.querySelector('header strong')!.textContent=mine?'MINE MAP':'FIELD JOURNAL';
      gear.setAttribute('aria-label',mine?'Cavern discoveries':'Equipment and portal artifacts');
      toggle.textContent=pad?'Materials (X)':'Materials (L)';
      if(mine){
        mine.survey(g.cave,g.player.translation());
        gearToggle.textContent=pad?'Caverns (L3)':'Caverns (G)';
        listCaverns(mine,pad);
        dialog.querySelector('small')!.textContent=pad?'LB/RB zoom · A pin · Y center':'Drag to pan · P pin · Scroll to zoom';
        dialog.showModal();home();return;
      }
      const {width,height}=g.cave,e=g.expedition!;
      e.survey(g,g.player.translation());
      for(const item of upgradesForSale)if(e.purse.upgrades.has(item.id)){
        const row=document.createElement('span');
        row.textContent=item.name+' · '+item.help;
        gear.append(row);
      }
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
      for(const c of chambers){
        if(c.id==='heart6' || c.id==='heart7')continue;
        const row=document.createElement('span'),owned=g.expedition!.relics.has(c.id);
        if(owned)row.append(pixels(enhancements[c.id]));
        const [x,y]=c.entry;
        row.append(owned ? c.label : surveyed(g,x,y) ? c.name+' · '+c.label.split(' · ')[0] : '◇  Undiscovered');
        gear.append(row);
      }
      gearToggle.textContent=pad?'Gear (L3)':'Gear (G)';
      const journalState=fieldJournal(g);
      pages=journalState.pages;
      pageBar.replaceChildren(...pages.map(({title},i)=>{
        const tab=document.createElement('button');
        tab.textContent=title;
        tab.onclick=()=>showPage(i);
        return tab;
      }));
      showPage(journalState.initial);
      dialog.querySelector('.world-key span')!.textContent=(e.purse.upgrades.has('lens')?'G Gold　 ':'')+e.findsCount+'/'+finds.length+' relics';
      land.width=width;land.height=height;
      for(let i=0;i<e.chart.length;i++){
        const cell=e.chart[i];if(!cell)continue;
        ink.fillStyle=cell===mapAir && Math.floor(i/width)>=game.surface![i%width] ? '#345266' : palette[cell];ink.fillRect(i%width,height-1-Math.floor(i/width),1,1);
      }
      for(const [x,y] of glowcaps)if(e.chart[x+y*width]===mapAir && isGlowcap(x,y)){
        ink.fillStyle=palette[glowcap];ink.fillRect(x,height-1-y,1,1);
      }
      dialog.querySelector('small')!.textContent=pad?'R3 page · LT/RT clues · LB/RB zoom · A pin · Y center':'Tab page · 1–8 clues · P pin · Scroll to zoom';
      dialog.showModal();home();
      if(openGear)showGear(true);
    },
    key(ev:KeyboardEvent){
      if(game.goldshaft && (ev.code==='Tab' || ev.code==='Enter' || ev.code==='Space'))return;
      ev.preventDefault();
      if(game.goldshaft && !gear.hidden && (ev.code==='ArrowUp' || ev.code==='ArrowDown')){
        cycleSite(ev.code==='ArrowDown'?1:-1);return;
      }
      if(!gear.hidden && gear.scrollHeight>gear.clientHeight && (ev.code==='ArrowUp' || ev.code==='ArrowDown')){
        gear.scrollTop+=ev.code==='ArrowDown' ? 36 : -36;
        return;
      }
      if(ev.code==='Tab'){if(!ev.repeat)showPage((page+(ev.shiftKey?-1:1)+pages.length)%pages.length);return;}
      if(!game.goldshaft && /^Digit[1-8]$/.test(ev.code)){if(!ev.repeat)inspect(Number(ev.code.slice(-1))-1);return;}
      const names:Record<string,string>={Escape:'close',KeyM:'close',KeyP:'pin',KeyL:'legend',KeyG:'gear',Home:'home',Equal:'in',Minus:'out'};
      if(names[ev.code]){if(!ev.repeat)action(names[ev.code]);return;}
      cx+=24/zoom*(Number(ev.code==='ArrowRight')-Number(ev.code==='ArrowLeft'));
      cy+=24/zoom*(Number(ev.code==='ArrowUp')-Number(ev.code==='ArrowDown'));draw();
    },
    pad(press:number,x:number,y:number){
      if(press&(Pad.map|Pad.menu|Pad.crouch))action('close');
      else if(press&Pad.roll)action('legend');
      else if(press&Pad.boots)action('gear');
      else if(game.goldshaft && !gear.hidden && press&(Pad.use|Pad.jet))cycleSite(press&Pad.use?1:-1);
      else if(!game.goldshaft && press&Pad.targets)showPage((page+1)%pages.length);
      else if(!game.goldshaft && press&Pad.use)browse(1);
      else if(!game.goldshaft && press&Pad.jet)browse(-1);
      else if(press&Pad.jump)action('pin');
      else if(press&Pad.hints)home();
      else if(press&Pad.previous)action('out');
      else if(press&Pad.next)action('in');
      else if(!gear.hidden && y && gear.scrollHeight>gear.clientHeight)gear.scrollTop-=y*8;
      else if(x || y){cx+=x*4/zoom;cy+=y*4/zoom;draw();}
    }
  };
}
