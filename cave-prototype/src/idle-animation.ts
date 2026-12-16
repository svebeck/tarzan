export type IdleSpeech = '♪' | '...' | 'zzz';

const IDLE_MOVES = ['whistle','scratch','shrug','bored','sleep'] as const;
type IdleMove = typeof IDLE_MOVES[number];

const FIRST_IDLE_DELAY = 3.2;
const BETWEEN_IDLES = 2.6;
const DURATIONS:Record<IdleMove,number>={whistle:2.5,scratch:1.75,shrug:2.05,bored:2.55,sleep:3.8};

const rest={head:0,lean:0,dip:0,frontArm:-1.35,frontElbow:0,backArm:-1.65,backElbow:0,toeLift:0};

function gesture(move:IdleMove,t:number):typeof rest & {speech?:IdleSpeech} {
  switch(move) {
    case 'whistle':
      return {...rest,head:.21+Math.sin(t*7)*.10,lean:.06+Math.sin(t*4)*.045,frontArm:-1.93,frontElbow:.78,
        backArm:-1.66,backElbow:.21,speech:'♪'};
    case 'scratch':
      return {...rest,head:-.20+Math.sin(t*13)*.045,lean:-.06,frontArm:1.12+Math.sin(t*19)*.09,
        frontElbow:.96+Math.sin(t*19)*.20,backArm:-1.76};
    case 'shrug':
      return {...rest,head:.18+Math.sin(t*6)*.11,lean:.08,frontArm:.43,frontElbow:.82,
        backArm:2.82,backElbow:-.86,speech:'...'};
    case 'bored':
      return {...rest,head:-.37+Math.sin(t*4)*.12,lean:-.16,dip:.085,frontArm:-1.58,frontElbow:.39,
        backArm:-1.15,backElbow:-.46,toeLift:.062*Math.max(0,Math.sin(t*15)),speech:'...'};
    case 'sleep': {
      const breath=Math.sin(t*3.2);
      return {...rest,head:-.63+breath*.16,lean:-.23+breath*.06,dip:.12+breath*.018,frontArm:-1.47,
        backArm:-1.57,speech:'zzz'};
    }
  }
}

export type IdlePose = ReturnType<typeof gesture> & {move:IdleMove;time:number;weight:number};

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
    const remaining=DURATIONS[move]-time;
    if(remaining<=0) {
      this.active=undefined;
      this.wait=BETWEEN_IDLES;
      return;
    }
    const blend=Math.min(1,time/.28,remaining/.35);
    const weight=blend*blend*(3-2*blend);
    return {...gesture(move,time),move,time,weight};
  }
}
