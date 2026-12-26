import { MathUtils, Vector3, type Camera } from 'three';
import type { Character } from './emberdeep.ts';
import { IDLE_MOVES, idlePose, type IdlePose } from './idle-animation.ts';
import type { Tool } from './upgrades.ts';
import { WalkCycle } from './walk-cycle.ts';
import './stride-preview.css';

const heroes:Character[]=['hearthkeeper','wayfarer','tinkerer'];
const swingRange:Record<Tool,number>={
  bow:Math.PI/6,bombs:Math.PI/5,hands:Math.PI*.295,pickaxe:Math.PI/4,shovel:Math.PI/4,grapple:Math.PI/6,drill:Math.PI/12
};

// Keep the same phase when switching. The original gait used the walking
// stride at every speed, with a fixed stance and continuous arm rotations.
export class StridePreview extends WalkCycle {
  original=false;
  slow=false;
  walk=false;
  private remaining=0;
  private distance=0;
  private gesture=0;
  private gestureTime=0;
  private readonly center=new Vector3();
  private readonly lens=document.createElement('figure');
  private readonly caption=document.createElement('figcaption');
  private readonly crop=document.createElement('canvas');
  private readonly ctx=this.crop.getContext('2d')!;

  private nextIdle() {
    this.remaining=0;
    this.gesture=(this.gesture+1)%IDLE_MOVES.length;
    this.gestureTime=0;
  }

  // Sample both versions on one clock, without the normal waits between gestures.
  idle(dt:number,standing:boolean) {
    if(!standing) {
      this.gestureTime=0;
      return;
    }
    this.gestureTime+=dt;
    const pose=idlePose(IDLE_MOVES[this.gesture],this.gestureTime);
    if(pose) return pose;
    this.nextIdle();
    return idlePose(IDLE_MOVES[this.gesture],0);
  }

  // Original joint angles, before the idle sprites were redrawn. Scratch
  // uses the near arm, as in the original rig's left/right swap.
  originalIdle({move,time:t,weight}:IdlePose) {
    const rest={weight,dip:0,toeLift:0,frontElbow:0,backElbow:0};
    switch(move) {
      case 'whistle':
        return {...rest,head:.21+Math.sin(t*7)*.10,lean:.06+Math.sin(t*4)*.045,
          frontArm:-1.93,frontElbow:.78,backArm:-1.66,backElbow:.21};
      case 'scratch':
        return {...rest,head:-.20+Math.sin(t*13)*.045,lean:-.06,frontArm:-1.76,
          backArm:1.12+Math.sin(t*19)*.09,backElbow:.96+Math.sin(t*19)*.20};
      case 'shrug':
        return {...rest,head:.18+Math.sin(t*6)*.11,lean:.08,frontArm:.43,frontElbow:.82,
          backArm:2.82,backElbow:-.86};
      case 'bored':
        return {...rest,head:-.37+Math.sin(t*4)*.12,lean:-.16,dip:.085,frontArm:-1.58,
          frontElbow:.39,backArm:-1.15,backElbow:-.46,toeLift:.062*Math.max(0,Math.sin(t*15))};
      case 'sleep': {
        const breath=Math.sin(t*3.2);
        return {...rest,head:-.63+breath*.16,lean:-.23+breath*.06,dip:.12+breath*.018,
          frontArm:-1.47,backArm:-1.57};
      }
    }
  }

  // Only the animation advances. Never move the body or simulate input.
  demoSpeed(standing:boolean,facing:number,dt:number) {
    if(!standing) this.remaining=0;
    if(this.remaining<=0) return 0;
    this.remaining-=dt;
    const speed=facing*(this.walk ? 2.48 : 6.2);
    this.distance+=speed*dt;
    return speed;
  }

  override reset() {
    super.reset();
    this.distance=this.remaining=0;
  }

  override get hipInset() { return this.original ? 0 : super.hipInset; }

  override update(x:number,speed:number,...rest:[number,number,number,number?]) {
    // Speed controls the walk/run blend. Actual travel still comes from x.
    super.update(x+this.distance,this.original ? MathUtils.clamp(speed,-4,4) : speed,...rest);
  }

  // Sample the actual framebuffer before WebGL discards it. Keep the
  // magnifier on the opposite side of the screen from the hero.
  showFrame(canvas:HTMLCanvasElement,camera:Camera,position:Vector3,moving:boolean,idle?:IdlePose,action?:string,pitch=0) {
    this.lens.hidden=!moving && !idle && !action;
    if(this.lens.hidden) return;
    const {x,y}=this.center.copy(position).project(camera);
    if(Math.abs(x)>.08) this.lens.classList.toggle('left',x>0);
    const label=(this.original ? 'Original' : 'New poses')+' · '+(idle?.move ?? action ?? (this.walk ? 'walk' : 'run'));
    if(this.caption.textContent!==label) this.caption.textContent=label;
    const {width:w,height:h}=this.crop;
    // Frame the targeted tile below the boots in both comparison modes.
    const offset=-3+Math.round(11*Math.max(0,-pitch)/(Math.PI/2));
    this.ctx.clearRect(0,0,w,h);
    this.ctx.drawImage(canvas,Math.round((1+x)*canvas.width/2)-w/2,
      Math.round((1-y)*canvas.height/2)-h/2+offset,w,h,0,0,w,h);
  }

  arms(tool:Tool,speed:number,crouch:number,slide:number,rest:number,backRest:number,lean:number,aiming:boolean) {
    const hands=tool==='hands',range=swingRange[tool],swing=this.armSwing;
    const blend=MathUtils.smoothstep(Math.abs(speed),.2,2.4)*(1-slide);
    const center=hands ? -range : -Math.PI/2;
    const front=MathUtils.lerp(center+range*swing,hands ? -1.075+.425*swing : -.115+.225*range*swing,crouch);
    const back=MathUtils.lerp(center-range*swing,-1.25-(hands ? .35 : .50*range)*swing,crouch);
    const arm=MathUtils.lerp(rest,front,blend);
    const carry=MathUtils.lerp(-.42+.32*range*swing,-.06+.16*range*swing,crouch);
    return {
      arm,back:blend>.01 ? MathUtils.lerp(backRest,back,blend)-lean : undefined,
      grip:hands ? 0 : blend*(carry-arm)+(tool==='pickaxe' && !aiming ? 1.17*(1-blend) : 0)
    };
  }

  mount(stage:HTMLElement,initial:Character,equip:(hero:Character)=>void,locked:()=>boolean) {
    let hero=initial;
    const bar=document.createElement('div');
    bar.id='stride-preview';
    this.crop.width=68;
    this.crop.height=50;
    this.lens.id='stride-lens';
    this.lens.hidden=true;
    this.lens.append(this.caption,this.crop);
    const actions=new Map<string,()=>void>();
    const control=(key:string,label:()=>string,change:()=>void)=>{
      const button=document.createElement('button'),kbd=document.createElement('kbd');
      button.type='button';
      kbd.textContent=key;
      const render=()=>button.replaceChildren(kbd,label());
      const activate=()=>{
        if(locked()) return;
        change();
        bar.classList.toggle('original',this.original);
        render();
        button.blur();
      };
      button.onclick=activate;
      actions.set('Key'+key,activate);
      render();
      bar.append(button);
    };
    control('V',()=>this.original ? 'Original' : 'New poses',()=>{this.original=!this.original;});
    control('C',()=>hero[0].toUpperCase()+hero.slice(1),()=>{
      hero=heroes[(heroes.indexOf(hero)+1)%heroes.length];
      equip(hero);
    });
    control('X',()=>this.walk ? 'Walk' : 'Run',()=>{this.walk=!this.walk;this.remaining=5;});
    control('I',()=>'Next idle',()=>this.nextIdle());
    control('T',()=>this.slow ? '¼×' : '1×',()=>{this.slow=!this.slow;});
    window.addEventListener('keydown',e=>{
      if(!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) actions.get(e.code)?.();
    });
    stage.append(bar,this.lens);
  }
}
