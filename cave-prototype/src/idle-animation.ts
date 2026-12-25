export type IdleSpeech = '♪' | '...' | 'zzz';

export const IDLE_MOVES = ['whistle','scratch','shrug','bored','sleep'] as const;
type IdleMove = typeof IDLE_MOVES[number];

const FIRST_IDLE_DELAY = 3.2;
const BETWEEN_IDLES = 2.6;
const DURATIONS:Record<IdleMove,number>={whistle:2.5,scratch:1.75,shrug:2.05,bored:2.55,sleep:3.8};

// Translations are in art pixels. Quarter turns keep the original glove and
// sleeve pixels intact. The free arm (backArm) is nearest the viewer.
const down=-Math.PI/2,up=Math.PI/2;
const rest={headX:0,headY:0,dip:0,frontArm:down,frontElbow:0,backArm:down,backElbow:0,
  shoulderLift:0,toeLift:0,eyesClosed:false};

function gesture(move:IdleMove,t:number,weight:number):typeof rest & {speech?:IdleSpeech} {
  const ready=weight>.55;
  const lift=(px:number)=>Math.round(px*weight);
  switch(move) {
    case 'whistle': {
      const note=Math.sin(t*7);
      return {...rest,headX:-lift(1),headY:lift(1+.7*note),dip:note>.55 ? -lift(1) : 0,
        backElbow:ready ? up : 0,eyesClosed:ready && note>.85,speech:'♪'};
    }
    case 'scratch': {
      const rub=Math.round(Math.sin(t*19));
      const raised=weight>.22;
      return {...rest,headX:lift(1),headY:-lift(1),backArm:raised ? Math.PI : down,
        backElbow:ready ? down : 0,shoulderLift:ready ? 2+rub : 0};
    }
    case 'shrug':
      return {...rest,headY:-lift(1),shoulderLift:lift(2+Math.sin(t*6)),
        frontArm:weight>.22 ? 0 : down,frontElbow:ready ? up : 0,
        backArm:weight>.22 ? Math.PI : down,backElbow:ready ? down : 0,speech:'...'};
    case 'bored':
      return {...rest,headX:lift(2),headY:-lift(1),dip:lift(1),backElbow:ready ? up : 0,
        toeLift:Math.sin(t*15)>.25 ? lift(1) : 0,eyesClosed:ready && t>1.3 && t<1.46,speech:'...'};
    case 'sleep': {
      const breath=Math.sin(t*3.2);
      return {...rest,headX:lift(3),headY:-lift(2-.65*breath),dip:lift(2-.65*breath),
        eyesClosed:ready,speech:'zzz'};
    }
  }
}

export type IdlePose = ReturnType<typeof gesture> & {move:IdleMove;time:number;weight:number};

export function idlePose(move:IdleMove,time:number):IdlePose|undefined {
  const remaining=DURATIONS[move]-time;
  if(remaining<=0) return;
  const blend=Math.min(1,time/.28,remaining/.35);
  const weight=blend*blend*(3-2*blend);
  return {...gesture(move,time,weight),move,time,weight};
}

export class IdleAnimation {
  private next=0;
  private wait=FIRST_IDLE_DELAY;
  private active:{move:IdleMove;time:number}|undefined;

  cancel() {
    this.wait=FIRST_IDLE_DELAY;
    this.active=undefined;
  }

  update(dt:number,standing:boolean):IdlePose|undefined {
    if(!standing) {
      this.cancel();
      return;
    }
    if(!this.active) {
      this.wait-=dt;
      if(this.wait>0) return;
      this.active={move:IDLE_MOVES[this.next],time:-this.wait};
      this.next=(this.next+1)%IDLE_MOVES.length;
    } else this.active.time+=dt;

    const {move,time}=this.active;
    const pose=idlePose(move,time);
    if(!pose) {
      this.active=undefined;
      this.wait=BETWEEN_IDLES;
    }
    return pose;
  }
}
