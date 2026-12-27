// Only exploration history survives a save. Temporary cues belong to the
// current descent and never delay a warning or block player input.
export type FeedbackSave={start:number;seen:string[]};
type Kind='record'|'milestone'|'area'|'market'|'contract'|'notice'|'warning'|'reward';
export type MineToast={kind:Kind;text:string};
const priority:Record<Kind,number>={warning:5,reward:4,record:3,milestone:3,notice:2,contract:1,market:1,area:0};

export class MineFeedback {
  private start:number;
  private seen:Set<string>;
  private queue:MineToast[]=[];
  private progress='';
  private lastBeat=-Infinity;
  private critical=false;
  constructor(best=0,saved?:FeedbackSave){
    this.start=saved?.start ?? best;
    this.seen=new Set(saved?.seen);
  }
  save(){return {start:this.start,seen:[...this.seen]};}
  returnHome(best:number){this.start=best;}
  reset(best:number){
    this.queue.length=0;
    this.progress='';
    this.critical=false;
    this.lastBeat=-Infinity;
    this.returnHome(best);
  }
  first(id:string){
    if(this.seen.has(id))return false;
    this.seen.add(id);
    return true;
  }
  depth(previous:number,best:number){
    if(best<=previous)return;
    const record=this.start>0 && previous<=this.start && best>this.start;
    const milestone=Math.floor(best/100)>Math.floor(previous/100);
    if(milestone)this.post('milestone',(record?'New record · ':'')+Math.floor(best/100)*100+' m');
    else if(record)this.post('record','New depth record · '+best+' m');
  }
  area(name:string){
    if(this.first('area/'+name))this.post('area',name);
  }
  contract(tracker:string,ready:boolean){
    if(this.progress===tracker)return;
    this.queue=this.queue.filter(t=>t.kind!=='contract' && t.text!==this.progress);
    this.progress=tracker;
    if(tracker)this.post(ready?'reward':'contract',tracker);
  }
  post(kind:Kind,text:string){
    if(!text || this.queue.some(t=>t.text===text))return;
    if(kind==='area' || kind==='market')this.queue=this.queue.filter(t=>t.kind!==kind);
    this.queue.push({kind,text});
    this.queue.sort((a,b)=>priority[b.kind]-priority[a.kind]);
    if(this.queue.length>5)this.queue.pop();
  }
  next(busy=false){
    if(!busy || this.queue[0]?.kind==='warning')return this.queue.shift();
  }
  heartbeat(time:number,hearts:number){
    if(hearts<=0 || hearts>1){this.lastBeat=-Infinity;this.critical=false;return false;}
    const critical=hearts<=.5,urgent=critical && !this.critical;
    this.critical=critical;
    if(!urgent && time-this.lastBeat<(critical ? 2.8 : 5))return false;
    this.lastBeat=time;
    return true;
  }
}
