// Coordinates are relative to the centre, with one pad arm equal to one unit.
export function padDirections(x:number,y:number) {
  const size=Math.max(Math.abs(x),Math.abs(y));
  if(size<.45)return [];
  const keys:string[]=[];
  if(Math.abs(x)>=size*.55)keys.push(x<0?'KeyA':'KeyD');
  if(Math.abs(y)>=size*.55)keys.push(y<0?'KeyW':'KeyS');
  return keys;
}

export function bindTouchControls(stage:HTMLElement,locked:()=>boolean,
  press:(key:string,time:number)=>void,release:(key:string)=>void) {
  const root=stage.querySelector<HTMLElement>('.touch')!;
  const pad=root.querySelector<HTMLElement>('.touch-pad')!;
  const buttons=root.querySelectorAll<HTMLButtonElement>('button[data-key]');
  // Track fingers independently so releasing Jump can't interrupt a held direction.
  const fingers=new Map<number,string[]>();
  function sync(time:number) {
    const keys=new Set([...fingers.values()].flat());
    for(const button of buttons){
      const key=button.dataset.key!;
      if(button.hasAttribute('data-held')===keys.has(key))continue;
      if(button.toggleAttribute('data-held',keys.has(key)))press(key,time);
      else release(key);
    }
  }
  function steer(e:PointerEvent) {
    const box=pad.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width-.5;
    const y=(e.clientY-box.top)/box.height-.5;
    fingers.set(e.pointerId,padDirections(x*3,y*3));
    sync(e.timeStamp);
  }
  pad.onpointermove=e=>{
    if(fingers.has(e.pointerId) && !locked())steer(e);
  };
  root.onpointerdown=e=>{
    if(locked() || !(e.target instanceof Element))return;
    const button=e.target.closest<HTMLButtonElement>('button');
    if(!button && e.target!==pad)return;
    e.preventDefault();
    if(pad.contains(e.target)){
      pad.setPointerCapture(e.pointerId);
      steer(e);
    }else if(button){
      button.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,[button.dataset.key!]);
      sync(e.timeStamp);
    }
  };
  root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>{
    if(fingers.delete(e.pointerId))sync(e.timeStamp);
  };
  return (keepDirection=false)=>{
    if(keepDirection){
      for(const [id,keys] of fingers)fingers.set(id,keys.filter(key=>key==='KeyA' || key==='KeyD'));
    }else fingers.clear();
    sync(0);
  };
}
