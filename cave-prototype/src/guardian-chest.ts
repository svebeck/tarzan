import * as T from 'three';
import {panel} from './woodland-art.ts';

export function guardianChest(frame:number){
  const group=new T.Group();
  const {rect:r}=panel(group,0,0,-.16,3,3,22);
  const ink='#140e21',edge='#71311f',amber='#d07322',gold='#ffb92c',sun='#fff194';
  // The brass rim stays put. The lid tilts back to expose the velvet
  // lining and a deep, empty tray. Each pose lands on the native pixel grid.
  const rise=[0,3,7,11,14,13][frame];
  const base=20+rise;
  if(frame){
    for(let i=0;i<rise+3;i++){
      const inset=1+Math.floor(i/4);
      r(inset,20+i,66-2*inset,1,ink);
      r(inset+2,20+i,62-2*inset,1,i<3?gold:amber);
      r(inset+6,20+i,54-2*inset,1,i<rise-3?'#10091c':'#3e1836');
    }
  }
  for(let i=0;i<22;i++){
    const inset=i<13?2:i<17?4:i<20?7:11;
    r(inset,base+i,66-2*inset,1,ink);
    if(i>19)continue;
    r(inset+2,base+i,62-2*inset,1,i>=18?sun:i>=15?gold:amber);
    r(inset+5,base+i,56-2*inset,1,frame?'#371333':i>15?'#d44833':i>10?'#ae2434':'#641933');
  }
  if(frame){
    r(8,base+1,50,12,'#632043');r(11,base+3,44,12,'#8e2d4d');
    r(14,base+5,38,10,'#541632');r(18,base+15,30,2,'#ad3d50');
    for(const x of [10,49]){
      r(x-1,base-2,8,6,ink);r(x,base,6,3,amber);r(x+1,base+2,4,1,sun);
    }
    // Raised hasp with an empty slot, clear of the front plate.
    r(27,base+18,12,11,ink);r(29,base+19,8,9,gold);r(30,base+27,6,1,sun);
    r(31,base+22,4,4,ink);
  }else{
    for(const y of [26,32]){r(8,y,50,1,'#48122a');r(8,y+1,50,1,'#e94e33');}
    for(const x of [10,49]){
      r(x-1,22,9,16,edge);r(x,22,6,16,gold);r(x+1,24,2,14,sun);
      r(x+2,28,3,3,edge);r(x+2,30,2,1,sun);
    }
  }
  // Heavy brass corners, feet and alternating planks.
  r(0,2,66,21,ink);r(2,4,62,17,amber);r(3,5,60,15,gold);
  r(6,7,54,10,edge);
  for(let x=7;x<60;x+=9){
    r(x,8,7,8,'#982338');r(x,14,7,2,'#ce3c33');r(x,9,1,5,'#c13437');
  }
  for(const x of [3,53]){
    r(x,0,10,19,ink);r(x+1,2,8,16,amber);r(x+1,5,6,13,gold);
    r(x+1,6,2,12,sun);r(x+3,10,4,4,edge);r(x+3,12,3,2,sun);
  }
  r(2,18,62,3,gold);r(3,20,60,1,sun);r(14,6,38,1,sun);
  if(frame){
    r(28,14,10,7,ink);r(29,15,8,5,amber);r(31,17,4,3,sun);
    r(32,16,3,2,edge);
    return group;
  }
  const y=20;
  for(let j=-10;j<=10;j++){
    const span=11-Math.abs(j);
    r(33-span,y+j,2*span,1,ink);
    if(span>2)r(35-span,y+j,2*span-4,1,j>1?sun:amber);
    if(span>4)r(37-span,y+j,2*span-8,1,j>0?'#075858':'#042034');
    if(span>5)r(38-span,y+j,2*span-10,1,j>0?'#84fff2':'#19a1af');
  }
  r(30,21,3,3,'#ffffff');
  return group;
}
