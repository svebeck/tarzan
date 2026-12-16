type Direction = {x:number;y:number};

export function keyboardAim(horizontal:number, vertical:number, facing:number):Direction {
  const x = horizontal || (vertical ? 0 : facing);
  const length = Math.hypot(x,vertical) || 1;
  return {x:x/length,y:vertical/length};
}

export function drillAim(horizontal:number, vertical:number, facing:number, velocity:Direction, pointer?:Direction):Direction {
  if(vertical) return keyboardAim(horizontal,vertical,facing);
  if(pointer) {
    const length = Math.hypot(pointer.x,pointer.y);
    if(length>.001) return {x:pointer.x/length,y:pointer.y/length};
  }
  if(!horizontal) {
    const speed = Math.hypot(velocity.x,velocity.y);
    if(speed>1) return {x:velocity.x/speed,y:velocity.y/speed};
  }
  return keyboardAim(horizontal,vertical,facing);
}
