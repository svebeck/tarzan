// Pixel coordinates, measured up from the bottom of the panel.
export type Brush=(x:number,y:number,width:number,height:number,color:string)=>void;
const ink='#201125',shade='#421d2a',dark='#652831',oak='#9c4430',sun='#d87937',edge='#ffc665';
const warmTimber={ink,shade,dark,oak,sun,edge};
export const wreckTimber={ink:'#10101c',shade:'#1a1b27',dark:'#2b2e3c',oak:'#414650',sun:'#626e7b',edge:'#a3afba'};

export function binding(r:Brush,x:number,y:number,width:number){
  r(x,y,width,6,ink);r(x+1,y+1,width-2,4,'#423047');
  r(x+2,y+2,width-5,3,'#765164');r(x+2,y+4,width-5,1,'#c18260');
  for(const u of [x+3,x+width-5]){
    r(u,y+1,2,2,ink);r(u,y+2,2,1,'#d3904e');r(u,y+3,1,1,'#ffde84');
  }
}

export function lashing(r:Brush,x:number,y:number,width:number){
  r(x,y,width,8,ink);
  for(let i=0;i<2;i++){
    const v=y+1+i*3;
    r(x+1,v,width-2,3,'#86442e');r(x+2,v+1,width-5,2,'#d08943');
    for(let j=2;j<width-3;j+=4){
      r(x+j,v+2,2,1,'#ffdc87');r(x+j+2,v+1,1,1,'#a34c29');
    }
  }
}

export function timberPost(r:Brush,x:number,y:number,h:number,w=12,{ink,shade,dark,oak,sun,edge}=warmTimber){
  const u=x-Math.floor(w/2);
  r(u,y,w,h,ink);r(u+1,y+1,w-2,h-2,shade);
  r(u+2,y+1,w-5,h-2,dark);r(u+2,y+2,Math.floor(w*.44),h-4,oak);
  r(u+2,y+3,2,h-6,sun);
  for(let v=5;v<h-12;v+=17){
    r(u+2,y+v,1,7,edge);r(u+4,y+v-4,1,9,dark);r(u+5,y+v+5,1,3,dark);
    r(x+1,y+v,1,11,shade);r(x+2,y+v+7,1,4,oak);
  }
  r(u+1,y+h-4,w-2,3,sun);r(u+2,y+h-2,w-4,1,edge);r(x-1,y+h-3,3,1,dark);
}

// Beam ends, split grain and offset straps. The lit upper edge is the landing surface.
export function beam(r:Brush,x:number,y:number,w:number,h:number,seed=0,{ink,shade,dark,oak,sun,edge}=warmTimber){
  r(x,y,w,h,ink);
  r(x+1,y+1,w-2,h-2,shade);
  r(x+1,y+2,w-2,h-4,dark);
  r(x+1,y+Math.floor(h*.38),w-2,Math.floor(h*.62)-1,oak);
  r(x+1,y+h-3,w-2,2,sun);r(x+2,y+h-2,w-4,1,edge);
  for(let u=4+(seed*7)%10;u<w-9;u+=19){
    const len=Math.min(w-u-2,7+(u+seed)%9);
    r(x+u,y+3,len,1,shade);r(x+u-2,y+4,3,1,dark);
    r(x+u+1,y+h-3,4,1,oak);
    if(h>=9)r(x+u+3,y+h-5,len-3,1,sun);
  }
  if(w>26)for(const u of [x+4,x+w-9]){
    r(u,y,5,h,ink);r(u+1,y+1,3,h-2,'#4e3241');r(u+1,y+1,1,h-2,'#936052');
    r(u+1,y+h-3,3,2,'#d98c42');r(u+1,y+h-2,2,1,'#ffe58f');
  }
}

export function deckTile(r:Brush,x:number,bridge:boolean,clamp:boolean){
  r(0,0,22,22,ink);
  for(let i=0;i<2;i++){
    const v=1+i*6,u=(x*13+i*5)%14;
    r(0,v,22,5,i?dark:shade);r(0,v+3,22,2,i?oak:dark);
    r(u,v+1,8,1,shade);r(u+3,v+2,4,1,ink);r(u+1,v+4,6,1,i?sun:oak);
    if((x+2*i)%4===1)r(15,v,1,5,ink);
  }
  const span=bridge?11:22;
  for(let u=0;u<22;u+=span){
    r(u,13,span-1,8,oak);r(u,14,span-1,2,dark);r(u+1,18,span-2,3,sun);
    r(u+1,21,span-2,1,edge);r(u+2,20,3,1,'#ffe3a0');
    r(u+5,17,Math.min(span-6,3+x%9),1,dark);
    r(u+2,15,2,3,ink);r(u+2,17,1,1,'#ffd880');
  }
  if(clamp){
    r(6,0,9,14,ink);r(7,1,6,12,'#523145');r(7,2,1,11,'#aa6350');
    for(const v of [2,9]){
      r(9,v,3,3,ink);r(9,v+1,2,2,'#c57432');r(9,v+2,2,1,edge);
    }
  }
}
