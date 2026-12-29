type Direction = {x:number;y:number};
export type AimMode = 'keyboard' | 'mouse';
export type AimPreference = 'auto' | AimMode;
export type ToolAim = {direction:Direction;keyboard:boolean};
const PICKAXE_AXIS_SLOPE = Math.tan(Math.PI/12);

export function aimPreference(value:string|null):AimPreference {
  return value==='keyboard' || value==='mouse' ? value : 'auto';
}

export function activeAim(preference:AimPreference,source:AimMode):AimMode {
  return preference==='auto' ? source : preference;
}

export function keyboardAim(horizontal:number, vertical:number, facing:number):Direction {
  const x = horizontal || (vertical ? 0 : facing);
  const length = Math.hypot(x,vertical) || 1;
  return {x:x/length,y:vertical/length};
}

export function toolAim(mode:AimMode,horizontal:number,vertical:number,facing:number,backpedal:boolean,pointer?:Direction):ToolAim {
  if(mode==='mouse') return {direction:pointer ?? {x:Math.sign(horizontal) || facing,y:0},keyboard:false};
  return {direction:keyboardAim(backpedal ? -horizontal : horizontal,vertical,facing),keyboard:true};
}

export function pickaxeAim(direction:Direction,keyboard:boolean):Direction {
  const {x,y}=direction;
  const side=Math.sign(x),vertical=Math.sign(y);
  if(keyboard) return {x:side,y:vertical};
  if(Math.abs(y)<=Math.abs(x)*PICKAXE_AXIS_SLOPE) return {x:side,y:0};
  if(Math.abs(x)<=Math.abs(y)*PICKAXE_AXIS_SLOPE) return {x:0,y:vertical};
  return {x:side,y:vertical};
}

export function drillAim(horizontal:number, vertical:number, facing:number, velocity:Direction, pointer?:Direction):Direction {
  if(pointer) {
    const length = Math.hypot(pointer.x,pointer.y);
    if(length>.001) return {x:pointer.x/length,y:pointer.y/length};
  }
  if(vertical) return keyboardAim(horizontal,vertical,facing);
  if(!horizontal) {
    const speed = Math.hypot(velocity.x,velocity.y);
    if(speed>1) return {x:velocity.x/speed,y:velocity.y/speed};
  }
  return keyboardAim(horizontal,vertical,facing);
}
