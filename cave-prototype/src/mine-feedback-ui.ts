import type {GameAudio} from './audio.ts';
import type {Game} from './game.ts';
import type {Goldshaft,MiningTool} from './goldshaft.ts';
import type {MineToast} from './mine-feedback.ts';
import {coinPixels,corePixels,depthArrow,homePixels,kit,packPixels} from './mine-hud.ts';
import {forge,radSuit,sporeMask} from './goldshaft-art.ts';
import {mapPixels,safetyPixels} from './exploration-art.ts';
import {torchIcon} from './torch-art.ts';
import {pixels} from './pixel-sheet.ts';

const icons={gold:coinPixels,cores:corePixels,kit,forge,torch:torchIcon,mask:sporeMask,
  suit:radSuit,thermo:safetyPixels[1],tank:safetyPixels[0],
  fuel:['.....kkkkkkk..','.kkk.khhhhhMk.','kWhMkkmkkkkMk.','.kkkerrrrrrrk.',
    '.keerrrrrrrRk.','.keyrrrwrrrRk.','.kerrrwwwrrRk.','.kerrwwwwwrRk.',
    '.kerrwwwwwrRk.','.kerrrwwwrrRk.','.kRrrrrrrrRRk.','.kRRRRRRRRRRk.','..kkkkkkkkkk..']};
type Thought=keyof typeof icons;
const labels:Record<Thought,string>={gold:'Gold needed',cores:'Guardian cores needed',kit:'Use a repair kit',
  forge:'Repair at an anvil',torch:'Buy torches at the lodge',mask:'Spore mask',suit:'Rad Suit',
  thermo:'Thermo Suit',tank:'Scuba tank',fuel:'Refill reserve at the lodge'};
const tools=['shovel','pickaxe','drill'] as const;
const badge={area:mapPixels,market:packPixels,contract:homePixels,record:depthArrow,milestone:depthArrow,reward:coinPixels};

function flare(element:Element,count:number){
  for(let i=0;i<count;i++){
    const spark=document.createElement('i');
    spark.className='mine-spark';
    element.append(spark);
    const angle=i*2*Math.PI/count,distance=14+(i%3)*6;
    const motion=spark.animate([
      {transform:'scale(0)',opacity:0},
      {transform:'scale(1.3)',opacity:1,offset:.23},
      {transform:'translate('+Math.round(Math.cos(angle)*distance)+'px,'+Math.round(Math.sin(angle)*distance)+'px)',opacity:0}
    ],{duration:570,delay:(i%3)*55,easing:'ease-out'});
    motion.onfinish=motion.oncancel=()=>spark.remove();
  }
}

export function mineFeedbackUI(stage:HTMLElement,audio:GameAudio){
  const health=stage.querySelector<HTMLElement>('#health')!;
  const fuel=stage.querySelector<HTMLElement>('#fuel')!;
  let thought:HTMLSpanElement|undefined;
  let until=0,lastThought:Thought|undefined;
  const cooldown=new Map<Thought,number>();
  let shield=0,lowFuel=false,empty=false,lowAir=false,hot=false,cloud=false,irradiated=false;
  let nextFuel=0,nextAir=0,nextHeat=0,checkLava=0,nearLava=false;
  const wear:Record<MiningTool,number>={pickaxe:0,shovel:0,drill:0};
  function reset(mine?:Goldshaft){
    cooldown.clear();
    until=nextFuel=nextAir=nextHeat=checkLava=0;
    lastThought=undefined;
    nearLava=lowFuel=lowAir=hot=cloud=irradiated=false;
    empty=!mine?.reserve;
    shield=mine?.shield ?? 0;
    for(const tool of tools)wear[tool]=mine?.condition(tool) ?? 0;
    health.removeAttribute('data-pulse');
    fuel.removeAttribute('data-low');
    fuel.toggleAttribute('data-empty',!!mine && empty);
  }
  function think(id:Thought,time:number,amount?:number){
    if(time<(cooldown.get(id) ?? 0))return;
    cooldown.set(id,time+(amount ? 2 : 10));
    lastThought=id;
    until=time+1.65;
    // The speech renderer measures each new element once. The count can
    // change the width even when one shortage immediately follows another.
    thought=document.createElement('span');
    thought.append(pixels(icons[id]));
    if(amount)thought.append(amount+' more');
    thought.setAttribute('aria-label',labels[id]+(amount?' '+amount:''));
  }
  function repair(mine:Goldshaft,time:number){think(mine.repairKit?'kit':'forge',time);}
  function update(game:Game,time:number,heartbeat:boolean,hints:boolean){
    const mine=game.goldshaft!;
    const pulse=game.hearts<=0?'':game.hearts<=.5?'critical':game.hearts<=1?'heart':'';
    if((health.dataset.pulse ?? '')!==pulse){
      if(pulse)health.dataset.pulse=pulse;
      else health.removeAttribute('data-pulse');
    }
    const beat=mine.feedback.heartbeat(time,game.hearts);
    if(heartbeat && pulse && beat)audio.mineCue(pulse);
    if(shield>0 && !mine.shield){
      const last=stage.querySelector('#mine-armour span');
      if(last)flare(last,8);
      audio.mineCue('armour');
    }
    shield=mine.shield;
    for(const tool of tools){
      const remaining=mine.condition(tool);
      if(remaining>wear[tool] && remaining===100){
        const slot=stage.querySelector('[data-tool="'+tool+'"]')!;
        flare(slot,7);
        slot.animate([{'--condition':wear[tool]+'%'},{'--condition':'100%'}],
          {duration:550,easing:'ease-out'});
      }
      if(remaining<=20 && (wear[tool]>20 || !remaining && wear[tool]>0)){
        audio.mineCue(remaining?'wear':'break');
        const slot=stage.querySelector('[data-tool="'+tool+'"]')!;
        slot.animate([{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:380,iterations:3});
        if(hints)repair(mine,time);
      }
      wear[tool]=remaining;
    }
    const depleted=mine.reserve<=0,low=game.fuel<game.maxFuel*.2;
    if(depleted!==empty){
      empty=depleted;
      fuel.toggleAttribute('data-empty',empty);
      if(empty){
        audio.mineCue('empty');
        if(hints)think('fuel',time);
      }
    }
    if(low!==lowFuel){
      lowFuel=low;
      fuel.toggleAttribute('data-low',low);
      if(low && time>=nextFuel){
        nextFuel=time+6;
        audio.mineCue('fuel');
      }
    }
    const short=game.inWater && game.oxygen<=game.maxOxygen*.25;
    if(short && !lowAir && time>=nextAir){
      nextAir=time+6;
      audio.mineCue('air');
      if(hints && !mine.scuba)think('tank',time);
    }
    lowAir=short;
    if(game.suitHeat>=.75 && !hot && time>=nextHeat){
      audio.playEffect('steamHiss',.6);
      nextHeat=time+6;
    }
    hot=game.suitHeat>=.75;
    if(!hints){until=0;return;}
    const exposure=mine.exposure;
    if(exposure.cloud && !exposure.filter && !cloud)think('mask',time);
    else if(exposure.hot && !exposure.suit && !irradiated)think('suit',time);
    cloud=!!exposure.cloud;
    irradiated=!!exposure.hot;
    if(!mine.thermo && time>=checkLava){
      checkLava=time+.3;
      const p=game.player.translation(),c=game.cave;
      const y=Math.floor(p.y-game.footOffset);
      let lava=false;
      for(let x=Math.floor(p.x)-2;x<=Math.floor(p.x)+2;x++){
        if(x<0 || x>=c.width)continue;
        const i=x+y*c.width;
        if(!c.solid[i] && (c.lava[i]>.25 || c.lava[i-c.width]>.25))lava=true;
      }
      if(lava && !nearLava)think('thermo',time);
      nearLava=lava;
    }
  }
  function show(status:HTMLElement,toast:MineToast){
    const {kind,text}=toast;
    if(kind==='record' || kind==='milestone'){
      const depth=stage.querySelector('.mine-counters>span:last-child');
      if(depth){
        flare(depth,kind==='record'?8:14);
        depth.animate([{color:'#fff',filter:'brightness(2)'},{color:'#ffc451',filter:'brightness(1)'}],{duration:480,iterations:3});
      }
      audio.mineCue(kind);
    }else if(kind==='area')audio.playEffect('gemTap',.72,false,{rate:1.32});
    const row=document.createElement('span');
    row.className='mine-toast '+kind;
    if(kind!=='notice' && kind!=='warning')row.append(pixels(badge[kind]));
    row.append(text);
    status.replaceChildren(row);
  }
  return {reset,think,repair,update,show,current(time:number){
    return lastThought && time<until ? thought : undefined;
  }};
}
