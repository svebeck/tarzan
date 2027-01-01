// Standard Gamepad layout, including Steam Input's Gamepad template.
export const Pad={
  jump:1<<0, crouch:1<<1, roll:1<<2, hints:1<<3,
  previous:1<<4, next:1<<5, jet:1<<6, use:1<<7, map:1<<8, menu:1<<9, boots:1<<10, targets:1<<11,
  up:1<<12,down:1<<13,left:1<<14,right:1<<15
} as const;
const directions=Pad.up|Pad.down|Pad.left|Pad.right;
const actions=Object.values(Pad).reduce((mask,bit)=>mask|bit,0);
type Sample=Pick<Gamepad,'buttons'|'axes'|'mapping'|'index'|'connected'>;

function buttons(pad:Sample,previous:number) {
  let bits=0;
  for(let i=0;i<16;i++) {
    const button=pad.buttons[i];
    if(!button) continue;
    const bit=1<<i;
    if(i===6 || i===7 ? button.value>(previous&bit ? .18 : .35) : button.pressed) bits|=bit;
  }
  return bits&actions;
}

function stick(value:number,negative:number,positive:number,previous:number,threshold:number) {
  const bit=value<0 ? negative : positive;
  return Math.abs(value)>(previous&bit ? threshold-.13 : threshold) ? bit : 0;
}

export class Controller {
  private slot=-1;
  private raw=0;
  private suppressed=0;
  private repeatAt=0;
  private repeatKey=0;
  held=0;
  pressed=0;
  nav=0;
  aim?:{x:number;y:number};
  disconnected=false;
  get x() { return Number(!!(this.held&Pad.right))-Number(!!(this.held&Pad.left)); }
  get vertical() { return Number(!!(this.held&Pad.up))-Number(!!(this.held&Pad.down)); }
  get y() { return this.vertical || (this.held&Pad.crouch ? -1 : 0); }

  clearForTransition(keepDirection=false){
    this.consume(keepDirection ? actions & ~(Pad.left|Pad.right) : actions);
  }

  // A held confirm must never become a jump, skip a scene or activate the next menu.
  consume(mask=actions) {
    this.suppressed|=this.raw&mask;
    this.held&=~mask;
    this.pressed&=~mask;
    if(mask&directions) this.repeatKey=this.nav=0;
  }

  // Returns true only for deliberate input, so an idle pad can't steal mouse aim.
  sample(pads:readonly (Sample|null)[],now:number) {
    let pad=pads[this.slot];
    this.disconnected=this.slot>=0 && (!pad?.connected || pad.mapping!=='standard');
    if(this.disconnected) {
      this.slot=-1;
      this.held=this.pressed=this.nav=this.repeatKey=this.raw=this.suppressed=0;
      this.aim=undefined;
      return false;
    }
    if(!pad) {
      pad=pads.find(p=>p?.connected && p.mapping==='standard' &&
        (buttons(p,0)!==0 || p.axes.slice(0,4).some(v=>Math.abs(v)>.4))) ?? null;
      if(!pad) return false;
      this.slot=pad.index;
    }
    const [lx=0,ly=0,rx=0,ry=0]=pad.axes;
    const keys=buttons(pad,this.raw);
    // Keep eight-way movement consistent with keyboard jumps and diagonal digging.
    const move=keys&directions ? 0 : stick(lx,Pad.left,Pad.right,this.raw,.37) |
      stick(ly,Pad.up,Pad.down,this.raw,.53);
    this.raw=keys|move;
    this.suppressed&=this.raw;
    const next=this.raw&~this.suppressed;
    this.pressed=next&~this.held;
    this.held=next;
    const previous=this.aim;
    const radius=Math.hypot(rx,ry);
    this.aim=radius>(previous ? .22 : .3) ? {x:rx/radius,y:-ry/radius} : undefined;

    // Menu repeat is independent of gameplay edges (especially double-tap Down).
    const direction=this.vertical ? next&(Pad.up|Pad.down) : this.x ? next&(Pad.left|Pad.right) : 0;
    this.nav=0;
    if(direction && (direction!==this.repeatKey || now>=this.repeatAt)) {
      this.nav=direction;
      this.repeatAt=now+(direction===this.repeatKey ? 105 : 340);
    }
    this.repeatKey=direction;
    return !!this.pressed || !!this.aim && (!previous || Math.abs(previous.x-this.aim.x)+Math.abs(previous.y-this.aim.y)>.075);
  }
}

let denied=false;
export function readControllers() {
  if(denied) return [];
  try { return navigator.getGamepads?.() ?? []; }
  catch(error) {
    // Avoid raising a permissions error every frame in restricted embeds.
    denied=error instanceof DOMException && error.name==='SecurityError';
    return [];
  }
}
