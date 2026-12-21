import type {Game} from './game.ts';
import {Pad} from './controller.ts';
import {camps,arenas,treasures,mapMarsh,mapLava,mapWater,mapAir} from './exploration.ts';
import {portals,safeLanding} from './relic-portals.ts';
import {finds} from './underworld.ts';
import {locationAt} from './open-world.ts';
import {upgrades} from './upgrades.ts';
import './explorer-map.css';

const palette=['#100b1b','#43344b','#bd6a39','#603375','#715b71','#83b646','#945137',
  '#f0be6b','#eff7ff','#706076','#6de3fa','#b1794c','#918285','#2dc6aa'];
palette[mapAir]='#302239';palette[mapWater]='#257ab2';palette[mapLava]='#ff6128';palette[mapMarsh]='#246851';

export function explorerMap(stage:HTMLElement,onClose:()=>void){
  const button=document.createElement('button');
  button.id='chart-button';button.hidden=true;button.textContent='Map';
  button.title='Exploration map';
  const dialog=document.createElement('dialog');
  dialog.id='explorer-map';
  dialog.setAttribute('aria-label','Field journal');
  dialog.innerHTML=`<header><strong>FIELD JOURNAL</strong><span></span><button data-act="close">Close</button></header>
    <canvas aria-label="Explored terrain"></canvas>
    <div class="chart-key">★ You　 ▲ Camp　 ◆ Find　 ⚔ Boss　 ◎ Portal　 × Pin　 <span></span></div>
    <footer><button data-act="out">−</button><button data-act="in">+</button>
    <button data-act="pin">Pin</button><button data-act="home">Center</button><small></small></footer>`;
  stage.append(button,dialog);
  const canvas=dialog.querySelector('canvas')!,ctx=canvas.getContext('2d')!;
  const land=document.createElement('canvas'),ink=land.getContext('2d')!;
  let game:Game,cx=0,cy=0,zoom=12,drag:number|undefined,lastX=0,lastY=0;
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
    for(const a of arenas)if(!e.won.has(a.id))mark(a.x,a.y+1,'⚔','#ff6262');
    for(const t of [...game.pickups.filter(p=>!game.owned.has(p.kind)),...treasures.filter(t=>e.available(t.id))]){
      const socket='id' in t ? portals.find(g=>g.relic.id===t.id) : undefined;
      mark(t.x,t.y,'◆',socket?.color ?? '#ffdb52');
      if(e.chart[Math.floor(t.x)+w*Math.floor(t.y)] && Math.hypot(cx-t.x,cy-t.y)<3)
        notes.push('kind' in t?upgrades[t.kind].name:t.label.split(' · ')[0]);
    }
    for(const t of finds)if(e.relics.has(t.id)){
      mark(t.x,t.y,'✓','#a8df89',true);
      if(Math.hypot(cx-t.x,cy-t.y)<2)notes.push(t.label+(e.installed.has(t.id)?' · Installed':' · Found'));
    }
    for(const gate of portals){
      const {from,to,color,relic}=gate;
      if(!e.discovered.has(from.id))continue;
      const active=e.linked(gate);
      if(Math.hypot(cx-from.x,cy-from.y-1)<2){
        const state=!e.installed.has(relic.id) ? 'Needs '+relic.label : !active ? 'Find other end' :
          safeLanding(game,to) ? 'Linked' : 'Blocked';
        const hidden=e.unknownReturn(gate);
        notes.unshift(from.name+' ↔ '+(hidden?'???':to.name)+' · '+state);
        if(active && !hidden){
          ctx.save();ctx.globalAlpha=.6;ctx.strokeStyle=color;ctx.lineWidth=2;
          ctx.beginPath();ctx.moveTo(x0+(from.x-cx)*zoom,y0+(cy-from.y-1)*zoom);
          ctx.lineTo(x0+(to.x-cx)*zoom,y0+(cy-to.y-1)*zoom);ctx.stroke();ctx.restore();
        }
      }
      mark(from.x,from.y+1,active?'◎':'○',color,true);
    }
    for(const pin of e.pins)mark(pin.x,pin.y,'×','#ed9afd',true);
    const p=game.player.translation();
    mark(p.x,p.y,'★','#7effed',true);
    ctx.fillStyle='#ffebae';
    for(const d of [-11,8]){ctx.fillRect(x0+d,y0,4,1);ctx.fillRect(x0,y0+d,1,4);}
    const explored=e.chart[Math.floor(cx)+w*Math.floor(cy)];
    dialog.querySelector('header span')!.textContent=notes[0] ?? (explored ? locationAt(game.surface!,cx,cy) : 'Uncharted')+' · '+Math.floor(cx)+' m';
  }
  function action(name:string){
    if(name==='close'){dialog.close();return;}
    if(name==='home'){home();return;}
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
    show(g:Game,pad:boolean){
      game=g;
      const {width,height}=g.cave,e=g.expedition!;
      e.survey(g,g.player.translation());
      dialog.querySelector('.chart-key span')!.textContent=e.findsCount+'/'+finds.length+' relics';
      land.width=width;land.height=height;
      for(let i=0;i<e.chart.length;i++){
        const cell=e.chart[i];if(!cell)continue;
        ink.fillStyle=cell===mapAir && Math.floor(i/width)>=game.surface![i%width] ? '#345266' : palette[cell];ink.fillRect(i%width,height-1-Math.floor(i/width),1,1);
      }
      dialog.querySelector('small')!.textContent=pad?'Stick pan · LB/RB zoom · A pin · Y center · B close':'Drag or arrows · Scroll to zoom · P pin';
      dialog.showModal();home();
    },
    key(ev:KeyboardEvent){
      ev.preventDefault();
      const names:Record<string,string>={Escape:'close',KeyM:'close',KeyP:'pin',Home:'home',Equal:'in',Minus:'out'};
      if(names[ev.code]){if(!ev.repeat)action(names[ev.code]);return;}
      cx+=24/zoom*(Number(ev.code==='ArrowRight')-Number(ev.code==='ArrowLeft'));
      cy+=24/zoom*(Number(ev.code==='ArrowUp')-Number(ev.code==='ArrowDown'));draw();
    },
    pad(press:number,x:number,y:number){
      if(press&(Pad.map|Pad.menu|Pad.crouch))action('close');
      else if(press&Pad.jump)action('pin');
      else if(press&Pad.hints)home();
      else if(press&Pad.previous)action('out');
      else if(press&Pad.next)action('in');
      else if(x || y){cx+=x*4/zoom;cy+=y*4/zoom;draw();}
    }
  };
}
