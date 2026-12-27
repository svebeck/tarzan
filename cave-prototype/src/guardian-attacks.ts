import {castDuration} from './deep-attacks.ts';
import {ART_PIXELS} from './render-scale.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import {arenaFloor,arenas,localColumn,vault,type Guardian} from './mine-arenas.ts';

// Time after the pose releases, including the last projectile's flight.
// The Dreamer's own arsenal already swaps between melee and ranged attacks.
export const castLength={hart:2.55,beetle:2.34,wyrm:2.1,knocker:1.75,bell:2.35,
  elder:2.4,toad:2.42,moth:2.2} satisfies Record<Exclude<Guardian,'spore'>,number>;
export type Spell=keyof typeof castLength;
export const pieces={hart:4,beetle:5,wyrm:3,knocker:5,bell:4,elder:5,toad:3,moth:6};

const clamp=(n:number)=>Math.max(0,Math.min(1,n));
function smooth(t:number,lo:number,hi:number){
  const u=clamp((t-lo)/(hi-lo));
  return u*u*(3-2*u);
}

// The Dreamer's face is inset 18,12 in the crest. Its eye bounds are in
// face pixels. Both the renderer and the hit tests follow this head joint.
export const dreamerEye={left:19,top:14,width:12,height:10};
export const dreamerPivot={x:32-18,y:-12};
export function spiritPose(m:PatrolMonster,time=0,acc=0,introPose?:number){
  const deep=m.spawnPoint.warden==='spore',toll=m.spawnPoint.warden==='bell';
  const t=m.attackTime===null ? -1 : m.attackTime+(deep ? 0 : acc*m.attackRate);
  const start=m.rules.windup;
  const aim=Math.min(1,m.arsenal?.progress ?? 0);
  const lift=introPose ?? Math.max(aim,smooth(t,0,start-.09)*(1-smooth(t,start-.08,start+.03)));
  const hit=smooth(t,start-.09,start)*(1-smooth(t,start+.16,start+.48));
  const rest=m.opening ? 1 : 0;
  const step=m.canAttack ? Math.sin(m.stride*.48) : 0;
  const clock=deep ? m.poseTime : time;
  const bob=Math.round(Math.sin(clock*3.6)*(toll ? 2 : 1)+Math.abs(step)*2);
  const top=(deep ? 109 : toll ? 135 : 74)+bob+lift*6-hit*7-rest*4;
  const lean=hit*6-lift*3;
  const headX=deep ? Math.round(lean+9) : lean+(toll ? 7 : 6);
  return {aim,lift,hit,rest,step,top,lean,headX,headY:Math.round(top)};
}

export function dreamerEyePosition(m:PatrolMonster){
  const {headX,headY}=spiritPose(m);
  const x=headX+dreamerEye.left+dreamerEye.width/2-dreamerPivot.x;
  const y=headY-dreamerEye.top-dreamerEye.height/2+dreamerPivot.y;
  return {x:x/ART_PIXELS,y:y/ART_PIXELS};
}

// The Hart uses Bristleback's joints. Its chest crystal follows the same
// fixed-step pose for both weapon queries and rendering, even during a rush.
export const hartHeart={width:18,height:16};
export function bearPose(m:PatrolMonster,time=0,acc=0,intro?:{pose:number;landing:number}){
  const hart=m.spawnPoint.warden==='hart';
  const t=m.attackTime===null ? -1 : m.attackTime+(hart ? 0 : acc*m.attackRate);
  const start=m.rules.windup,end=start+m.rush;
  const rear=intro ? intro.pose : smooth(t,.06,.46)*(1-smooth(t,start-.29,start));
  const stomp=m.pawSlam || m.spell==='hart';
  const slam=stomp ? smooth(t,start-.18,start)*(1-smooth(t,start+.16,start+.48)) : 0;
  const drive=stomp ? 0 : smooth(t,start-.14,start)*(1-smooth(t,end-.04,end+.14));
  const rest=smooth(t,end-.04,end+.13)*(1-smooth(t,m.attackDuration-.32,m.attackDuration));
  const stride=intro ? intro.landing*9.42 : m.stride*.19;
  const pace=intro ? 1-intro.landing : (t<0 ? .45 : drive)*(1-m.collapse);
  const bob=Math.abs(Math.sin(stride))*pace*2;
  const breath=Math.sin((hart ? m.poseTime : time)*3)*(1-drive);
  const shoulders=(hart ? 94 : 46)+rear*(hart ? 22 : 30)-drive*4-rest*4+bob+breath-10*slam;
  const chestX=(hart ? -48 : -23)-7*rear;
  const x=(Math.round(chestX)+35)/ART_PIXELS,y=(Math.round(shoulders)-36)/ART_PIXELS;
  return {t,start,rear,stomp,drive,rest,stride,pace,bob,shoulders,chestX,x,y};
}

// Keep the mask and its damage target on the same whole-pixel head pose.
export const rootMask={width:34,height:36};
export function rootKingPose(m:PatrolMonster,introWind?:number){
  const age=m.attackTime ?? -1,t=age-m.rules.windup;
  const wind=introWind ?? smooth(age,0,m.rules.windup-.12)*(1-smooth(t,-.12,0));
  const bowed=m.opening ? 13 : 0;
  const slam=!m.spell && t>=0 && t<.24;
  const trunkY=114+Math.round(Math.sin(m.poseTime*2)*2+wind*5-bowed-(slam?6:0));
  const x=Math.round(4+bowed*.65)/ART_PIXELS;
  const y=(trunkY+2-rootMask.height/2)/ART_PIXELS;
  return {x,y,trunkY,wind,slam};
}

// The pendant hangs off the head. Sample the jump, breath, spit and sway
// on the simulation clock so tools and missiles track the painted lantern.
export const mawLamp={width:17,height:21};
export function lanternPose(m:PatrolMonster,introWind?:number){
  const age=m.attackTime ?? -1,t=age-m.rules.windup;
  const wind=introWind ?? smooth(age,0,m.rules.windup-.12)*(1-smooth(t,-.12,0));
  const hop=Math.sin(Math.PI*(m.travel?.progress ?? 0));
  const sway=Math.sin(m.poseTime*3);
  const spit=t>=0 && t<.24;
  const breath=Math.round(sway*2+wind*8-(spit?5:0)-(m.opening?6:0));
  const headX=9+Math.round(5*hop+3*wind+(spit?6:0)),headY=69+breath;
  const lampX=44+Math.round(sway*3),lampY=-5;
  const x=(headX+lampX+mawLamp.width/2)/ART_PIXELS;
  const y=(headY+lampY-mawLamp.height/2)/ART_PIXELS;
  return {x,y,headX,headY,lampX,lampY,wind,hop,breath};
}

// Both upper wings mirror one panel. Keep its two eyes on the same pixel
// grid for combat and drawing, even when the wings tuck in after a volley.
export const mothEye={left:22,top:13,width:22,height:14};
export function mothPose(m:PatrolMonster,arrival=0,introWind?:number){
  const age=m.attackTime ?? -1,t=age-m.rules.windup;
  const wind=introWind ?? smooth(age,0,m.rules.windup-.12)*(1-smooth(t,-.12,0));
  const pulse=Math.sin(m.poseTime);
  const end=m.spell ? castLength.moth : castDuration('moth',m.attackPhase===2);
  const fall=smooth(t,end,end+.35)*(1-smooth(age,m.attackDuration-.32,m.attackDuration));
  const y=Math.round(98+wind*12+4*pulse-22*fall+18*arrival);
  const fold=Math.round(12*fall+4*pulse+arrival*9);
  const wingX=10-fold,wingY=y+Math.round(15+pulse*5-19*fall);
  return {y,fold,wingX,wingY};
}
export function mothEyePosition(m:PatrolMonster){
  const {wingX,wingY}=mothPose(m);
  return {x:(wingX+mothEye.left+mothEye.width/2)/ART_PIXELS,
    y:(wingY-mothEye.top-mothEye.height/2)/ART_PIXELS};
}

// The eye is the pivot of the skull. Combat and the sprite use the same
// rounded pixel coordinates, including the raised horn and the low rush.
export const emberEye={left:20,top:51,width:22,height:14};
export function emberhornPose(m:PatrolMonster,introPose?:number){
  const age=m.attackTime ?? -1,t=age-m.rules.windup;
  const wind=introPose ?? smooth(age,0,m.rules.windup-.12)*(1-smooth(t,-.12,0));
  const lift=wind*(m.spell ? 16 : 6)-(m.opening ? 6 : 0);
  const x=7-Math.round(6*wind)+emberEye.left+emberEye.width/2;
  const y=Math.round(87+lift-(t>=0 && t<m.rush ? 5 : 0))-emberEye.top-emberEye.height/2;
  return {x:x/ART_PIXELS,y:y/ART_PIXELS,lift};
}

function bolt(x:number,y:number,live:boolean,r=.3,h=r){
  return {x,y,live,r,h};
}

// Sample one piece of a committed attack. Rendering and damage use exactly
// these coordinates, including when a mine scroll rebases the vertical axis.
export function spellPiece(m:PatrolMonster,i:number){
  const style=m.spell;
  if(!style || !m.hearts || m.attackTime===null || i>=pieces[style])return;
  const area=m.spawnPoint,late=m.attackPhase===2;
  const t=m.attackTime-m.rules.windup;
  if(t>=castLength[style])return;
  const inside=(x:number)=>area.arenaSide ?
    localColumn(area,x)>=4 && localColumn(area,x)<arenas[style].wall :
    x>=area.left-1 && x<=area.right+1;
  const sign=i%2 ? -1 : 1;
  const dx=m.castX-m.x;
  switch(style){
    case 'hart':{
      // Hooves break the ice. Two ridges race outwards, then a second pair.
      if(i>=2 && !late)return;
      const a=t-(i>=2 ? .85 : 0);
      if(a<-.54)return;
      const x=m.x+sign*(1.15+Math.max(a,0)*10);
      if(!inside(x))return;
      return bolt(x,m.y+.42,a>=0,.45,.42);
    }
    case 'beetle':{
      // Hot vents spit magma onto the miner's last foothold. The far vent
      // follows the near one, so jumping in place over a charge won't work.
      const near=area.arenaSide ? (localColumn(area,m.x)<15 ? 11 : 19) : 11;
      const col=i%2 ? 30-near : near;
      const from=area.arenaSide ? area.x+(col-16)*area.arenaSide : m.x;
      const a=t-(i%2)*.48;
      if(i<2){
        if(a<-.8 || a>.94)return;
        const h=1.6*clamp(a*4)*clamp((.94-a)*3);
        return bolt(from,area.y+h,h>.2,.46,h);
      }
      if(a<.14 || i===4 && !late)return;
      const u=(a-.14)/1.54;
      const x=from+(m.castX+(i===4 ? -m.facing*3 : 0)-from)*u;
      const y=area.y+1.6*(1-u)+18*u*(1-u)+.28;
      if(!inside(x) || y<arenaFloor(area,x))return;
      return bolt(x,y,true,.35);
    }
    case 'knocker':case 'moth':{
      // Debris breaks loose in pairs. Moth scales instead rain in a sweep.
      const count=pieces[style]-(late ? 0 : 2);
      if(i>=count)return;
      const rock=style==='knocker';
      const n=Math.ceil(i/2);
      const x=m.castX+(rock ? n*sign*2 : m.facing*(i-(count-1)/2)*1.6);
      if(!inside(x))return;
      const a=t-(rock ? n*.29 : i*.21);
      if(a<-.62)return;
      const top=area.y+(area.arenaSide ? vault(style,localColumn(area,x)) : 6)-.48;
      const y=top-(a<0 ? .08*Math.sin(40*a) : (rock ? 12*a*a : 10*a));
      if(y<arenaFloor(area,x))return;
      return bolt(x,y,a>=0,rock ? .39 : .26);
    }
    case 'elder':{
      // The king casts a canopy of thorn pods, with room between landings.
      if(i>=3 && !late)return;
      const n=Math.ceil(i/2),a=t-n*.32;
      if(a<-.62)return;
      const u=Math.max(0,a)/1.55;
      const x=m.x+sign*1.72*(1-u)+(dx+sign*n*2.85)*u;
      const y=m.y+4.1*(1-u)+11*u*(1-u)+.35;
      if(!inside(x) || y<arenaFloor(area,x))return;
      return bolt(x,y,a>=0,.36);
    }
    case 'bell':{
      // Converging echoes travel inward at jumping height, then ankle height.
      if(i>=2 && !late)return;
      const a=t-(i>=2 ? .92 : 0);
      if(a<-.58)return;
      // Don't let an echo spawn outside the chamber and enter without warning.
      if(!inside(m.castX+sign*7))return;
      const x=m.castX+sign*(7-10*Math.max(0,a));
      if(a>1.4 || !inside(x))return;
      return bolt(x,area.y+(i>=2 ? .58 : 1.64),a>=0,.3);
    }
    case 'toad':case 'wyrm':{
      const light=style==='toad';
      if(i===2 && !late)return;
      const a=t-i*(light ? .46 : .34);
      if(a<-.56)return;
      const u=Math.max(0,a)/(light ? 1.43 : 1.12);
      const startX=m.facing*(light ? 2.67 : .7);
      const startY=light ? 2.56 : 2.65;
      const targetY=m.castY+(light ? 0 : [0,1.8,-.52][i]);
      const x=m.x+startX*(1-u)+dx*u;
      const y=m.y+startY*(1-u)+targetY*u+(light ? sign*.7*Math.sin(Math.PI*u) : 0);
      if(!inside(x) || y<arenaFloor(area,x))return;
      return bolt(x,y,a>=0,.28);
    }
  }
}

export function spellContact(m:PatrolMonster,p:{x:number;y:number},halfHeight:number){
  if(!m.spell)return 0;
  for(let i=0;i<pieces[m.spell];i++){
    const a=spellPiece(m,i);
    if(a?.live && Math.abs(a.x-p.x)<a.r+.32 && Math.abs(a.y-p.y)<a.h+halfHeight)
      return Math.sign(p.x-a.x)||m.facing;
  }
  return 0;
}
