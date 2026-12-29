import * as T from 'three';
import {beam,timberPost,lashing,binding} from './timber-art.ts';
import {canvasSail,cannonBattery,deckBarricade} from './ship-art.ts';
import {panel} from './woodland-art.ts';
import {islandRigging} from './island-rigging.ts';
import {channelFalls,pressureJet} from './island-falls.ts';
import {falls,type IslandTrial,ports,raceHeight,winches,volley} from './island-trial.ts';

type Brush=ReturnType<typeof panel>['rect'];
const ink='#20122c',oak='#73332a',plank='#b3542f',gold='#ffac32',light='#fff39b',
  red='#dc3342',blue='#1160a6',foam='#a6ffff',green='#46f3ab',steel='#45445e';
function spar(r:Brush,x:number,y:number,w:number) {
  beam(r,x,y,w,8);
}
function rope(r:Brush,x:number,y:number,h:number) {
  r(x,y,4,h,ink);r(x+1,y,2,h,oak);
  for(let j=0;j<h-2;j+=4) {r(x+1,y+j,1,2,gold);r(x+2,y+j+1,1,2,light);}
}
function disc(r:Brush,x:number,y:number,a:number,c:string) {
  for(let i=-a;i<=a;i++) {
    const w=Math.round(Math.sqrt(a*a-i*i));r(x-w,y+i,2*w+1,1,c);
  }
}
function wheel(r:Brush,x:number,y:number) {
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    for(let j=2;j<16;j++)r(x+j*Math.cos(a)-1,y+j*Math.sin(a)-1,3,3,ink);
    for(let j=2;j<15;j++)r(x+j*Math.cos(a),y+j*Math.sin(a),1,1,light);
  }
  for(const [a,c] of [[12,ink],[10,plank],[9,gold],[8,ink],[6,steel],[4,ink],[3,light]] as const)disc(r,x,y,a,c);
}
function pennant(r:Brush,x:number,y:number,c:string) {
  rope(r,x,y,32);
  for(let i=0;i<18;i++) {
    const h=12-Math.floor(i*.55);
    r(x+i+4,y+30-h,1,h,ink);r(x+i+4,y+31-h,1,h-2,c);
  }
  r(x+7,y+24,6,2,light);r(x+9,y+22,2,6,light);
}
function keg(r:Brush) {
  disc(r,12,12,11,ink);disc(r,12,12,10,oak);disc(r,12,12,8,steel);
  disc(r,12,12,7,ink);disc(r,12,12,6,red);
  for(let j=0;j<7;j++){r(9+j,9+j,2,2,light);r(9+j,15-j,2,2,light);}
  r(4,17,3,2,light);r(6,19,4,2,gold);
}

export function islandArt(root:T.Group,s:IslandTrial) {
  const ticks:(()=>void)[]=[islandRigging(root,s)];
  const draw=(x:number,y:number,w:number,h:number,z=.86)=>panel(root,x,y,z,w,h,16);
  const marker=(x:number,y:number,on:()=>boolean)=>{
    const {mesh,rect:r}=draw(x,y,2,2);
    wheel(r,16,16);
    const star=draw(x,y+.66,.7,.7,.9);
    disc(star.rect,5,5,5,ink);disc(star.rect,5,5,4,green);star.rect(3,6,3,2,light);
    ticks.push(()=>{star.mesh.visible=on();mesh.rotation.z=on()?Math.PI/8:0;});
  };
  const chain=(x:number,y:number,h:number)=>{
    const {rect:r,mesh}=draw(x,y,.6,h,.72);
    for(let j=0;j<h*16;j+=8) {
      r(1,j,7,10,ink);r(2,j+1,5,8,steel);r(3,j+2,3,6,ink);r(2,j+5,1,4,foam);
    }
    return mesh;
  };
  const stripe=(x:number,y:number,w=1)=>{
    const {rect:r,mesh}=draw(x,y,w,1);
    for(let j=0;j<16;j++)for(let i=0;i<w*16;i++)
      r(i,j,1,1,((i+j)%10)<5?ink:gold);
    for(const j of [0,13])spar(r,0,j-2,16*w);
    ticks.push(()=>{mesh.visible=!s.open;});
  };
  for(const p of s.pads) {
    const w=Math.round(p.width*16),kind=p.kind;
    const boat=kind==='ferry'||kind==='sloop'||kind==='dinghy'||kind==='skiff';
    const {rect:r,mesh}=draw(p.x,p.y-2,p.width,2,kind==='lift'?.84:.68);
    if(boat) {
      for(let j=0;j<17;j++) {
        const d=17-j;
        r(d,12+j,w-2*d,1,ink);r(d+2,12+j,w-2*d-4,1,j%5===0?oak:kind==='sloop'?blue:kind==='skiff'?red:plank);
      }
      for(let i=16;i<w-10;i+=16) {disc(r,i,22,4,ink);disc(r,i,22,2,light);}
    }
    if(kind==='net') {
      for(let i=0;i<w;i++)for(let j=0;j<26;j++)if((i+j)%12<2 || (i-j+36)%12<2)r(i,j,1,1,j%2?gold:oak);
      spar(r,0,0,w);
    }
    if(kind==='rib'||kind==='lift') {
      for(const i of [3,w-10])rope(r,i,0,28);
      spar(r,0,12,w);
      if(kind==='lift')wheel(r,w/2,15);
    }
    if(kind==='raft') {
      // Lashed buoyant logs with a continuous deck, visible as the bow dips.
      r(3,8,w-6,17,ink);spar(r,3,17,w-6);spar(r,6,10,w-12);
      for(const u of [8,w-14]) {
        rope(r,u,9,23);r(u+3,10,1,20,gold);
      }
      for(let i=0;i<6;i++)r(w-22+i,12+i,2,12-i*2,light);
    }
    spar(r,0,24,w);
    if(kind==='spar') {
      for(const x of [3,w-12])lashing(r,x,23,10);
      for(let j=0;j<6;j++)r(j*10,20-j%3,6,2,foam);

    }
    ticks.push(()=>{
      mesh.position.x=p.x;mesh.position.y=p.y-1+mesh.position.z/7;
      if(kind==='raft')mesh.rotation.z=s.raftTilt;
      if(kind==='skiff')mesh.rotation.z=s.escapeTilt;
    });
    if(kind==='sloop'||kind==='sail'||kind==='ferry') {
      const mast=draw(p.x,p.y,5,7,-.5),b=mast.rect;
      timberPost(b,40,0,107,9);spar(b,5,74,70);lashing(b,33,74,14);
      const tint=kind==='sloop'?blue:red;
      pennant(b,37,77,tint);
      canvasSail(b,40,74,30,51,kind==='sloop');
      if(kind==='sail') {
        // The red sail is the upper yard of a second vessel.
        const hull=draw(p.x,24,10,9,-.85),h=hull.rect;
        for(let j=0;j<25;j++) {
          const d=25-j;
          h(d,j,160-2*d,1,ink);h(d+2,j,156-2*d,1,j%7===0?plank:oak);
        }
        spar(h,0,24,160);rope(h,78,32,112);
        for(let i=0;i<4;i++) {
          disc(h,32+i*32,16,6,ink);disc(h,32+i*32,16,4,gold);
        }
        for(let i=0;i<110;i++)for(const d of [-1,1])h(78+d*(110-i)*.54,i+32,2,1,ink);
        ticks.push(()=>{hull.mesh.position.x=p.x;});
      }
      if(kind==='sloop') {
        const ladder=draw(p.x,p.y,1.3,5,-.1);
        rope(ladder.rect,2,0,80);rope(ladder.rect,15,0,80);
        for(let j=0;j<10;j++)beam(ladder.rect,0,j*8,21,5);
        ticks.push(()=>{ladder.mesh.position.x=p.x;});
      }
      ticks.push(()=>{mast.mesh.position.x=p.x;});
    }
  }
  function cabin(a:number,b:number,y:number,top:number,storey:number) {
    const {rect:r}=draw((a+b)/2,y,b-a,top-y,-.82);
    const w=16*(b-a);
    for(let v=0;v<(top-y)*16;v+=8) {
      r(0,v,w,8,ink);r(0,v+1,w,7,v%24===0?'#572636':'#452135');
      r(0,v+7,w,1,'#6d3231');
      for(let j=v%24*4;j<w;j+=96){
        r(j,v,2,8,ink);r(j+5,v+4,2,2,ink);
        r(j+11,v+5,18,1,'#321729');r(j+43,v+3,32,1,'#351827');
      }
    }
    for(let row=0;row<(top-y)*16;row+=storey*16) {
      for(let u=0;u<w;u+=96) {
        timberPost(r,u+6,row,storey*16);
        binding(r,u-1,row+6,14);binding(r,u-1,row+storey*16-14,14);
        for(let j=0;j<23;j++)for(const d of [-1,1]){
          const x=u+4+j*d,y=row+storey*16-39+j;
          r(x,y,6,6,ink);r(x+1,y+1,4,4,'#653032');
          r(x+1,y+3,3,1,'#a3573a');
        }
        if(storey<4 || u+75>=w)continue;
        const mid=row+(storey===8?60:42);
        for(const [radius,col] of [[21,ink],[18,plank],[16,gold],[14,ink],[12,blue],[9,'#288cb3']] as const)
          disc(r,u+54,mid,radius,col);
        r(u+46,mid+4,11,2,foam);r(u+53,mid-10,2,22,ink);r(u+42,mid,24,2,ink);
      }
    }
  }
  function bubbles(x:number,y:number,width:number,h:number,active:()=>boolean){
    const cloud=draw(x,y,width,h,.83);
    const ctx=(cloud.mesh.material.map!.image as HTMLCanvasElement).getContext('2d')!;
    let last=-1;
    ticks.push(()=>{
      const now=Math.floor(s.time*18);
      if(now===last)return;
      last=now;
      const surge=active();
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      for(let i=0;i<(surge?54:24);i++){
        const f=((i*17.84+i*i*.103)%1+s.time*(surge?1.12:.53))%1;
        const u=(.14+.72*(i*17%53)/53)*width*16+Math.sin(i+f*7)*4;
        const v=Math.floor((1-(1-f)**2)*16*h);
        const a=i%4?1:2;
        cloud.rect(u-a+1,v,2*a-1,1,'#2cbad1');
        cloud.rect(u-a,v+1,1,2*a-1,foam);
        cloud.rect(u+a,v+1,1,2*a-1,'#4faabb');
        cloud.rect(u-a+1,v+2*a,2*a-1,1,'#ddffff');
      }
      cloud.mesh.material.map!.needsUpdate=true;
    });
  }
  switch(s.id) {
    case 201: {
      const {rect:r,mesh}=draw(24,26,1,10,-.18);
      rope(r,6,0,160);
      for(let j=0;j<8;j++)r(4,j*5,8,4,j%2?light:red);
      const frame=draw(30,35,16,2,-.26);spar(frame.rect,0,14,256);
      const davit=draw(24,26,4,10,-.51);
      for(let i=0;i<48;i++){
        davit.rect(i,101+i,6,9,ink);davit.rect(i,103+i,6,5,oak);davit.rect(i,107+i,6,1,gold);
      }
      timberPost(davit.rect,7,0,160,11);
      binding(davit.rect,0,4,15);binding(davit.rect,0,101,15);lashing(davit.rect,0,144,15);
      ticks.push(()=>{mesh.visible=!s.stage;});
      break;
    }
    case 202:
      ticks.push(channelFalls(root,s));
      for(const [x,w,h] of [[30.5,5,falls.top+2],[52,8,falls.top+3]]) {
        const {rect:r}=draw(x,h-3,w+5,10,-.3);
        for(const d of [-1,1])for(let i=0;i<70;i++) {
          const u=(w+5)*8+d*(w*8+23-i*.55);
          r(u-10,i,20,1,ink);r(u-8,i,15,1,i%12===1?steel:'#372842');
          if(i%11>3)r(u+d*6,i,2,1,'#75506a');
        }
      }
      for(const [x,y] of [[29,falls.top+2],[42,falls.top]]) {
        const {rect:r}=draw(x,y,2,1.5);
        for(const [size,col] of [[6,ink],[3,light]] as const)for(let i=-10;i<=10;i++) {
          const v=x===29 ? 5+Math.abs(i) : 14-Math.abs(i);
          r(16+i,v-size/2,1,size,col);
        }
      }
      break;
    case 203:case 212:case 216: {
      const {rect:r,mesh}=draw(23.5,29.8,1.5,1.5,.94);keg(r);
      if(s.id===203) {
        const cover=draw(27.5,30,1.3,2,.79);
        timberPost(cover.rect,10,0,32,19);
        for(const y of [2,21])binding(cover.rect,0,y,21);
        ticks.push(()=>{cover.mesh.visible=!s.shieldBroken;});
        // Short iron outlets set into the rock below the walking surface.
        for(const x of [42,49,56]) {
          const {rect:g}=draw(x,23.75,2,1.125,.7);
          for(let row=0;row<17;row++) {
            const inset=Math.max(0,row-11,2-row);
            g(inset,row,32-inset*2,1,'#130f24');
            if(row>0 && row<16)g(inset+1,row,30-inset*2,1,row>13?'#786074':steel);
            if(row>2 && row<13)g(inset+3,row,26-inset*2,1,'#090e1e');
          }
          for(let i=6;i<28;i+=6) {
            g(i,3,3,10,'#2c233e');g(i,6,1,7,'#645775');
          }
          for(const i of [2,28]) {g(i,8,2,2,'#ac6542');g(i,9,1,1,'#eaa75c');}
        }
        const fuse=draw(30,30,12,1);
        for(let i=0;i<190;i+=5)fuse.rect(i,1,4,2,i%2?gold:red);
        ticks.push(()=>{fuse.mesh.visible=!s.open;});
      } else if(s.id===216) {
        for(const [i,x] of [45,82].entries())marker(x,i?34:39,()=>s.stage>i);
        for(const [a,b] of [[25,44],[60,81]]) {
          const rail=draw((a+b)/2,raceHeight(b)-1,b-a,7,-.4);
          for(let i=0;i<(b-a)*16;i++)rail.rect(i,(raceHeight(a+i/16)-raceHeight(b))*16,1,4,i%10<4?gold:ink);
        }
      }
      ticks.push(()=>{
        mesh.visible=!s.open && (s.id===203 || !!s.barrel) && !(s.id===212 && s.stage===2);
        if(s.id!==203) {
          mesh.position.set(s.barrel,s.id===212?s.kegY:raceHeight(s.barrel),.94);
          mesh.rotation.z=-s.barrel*1.35;
        }
      });
      break;
    }
    case 204: {
      bubbles(41,23,4,3,()=>s.open);
      ticks.push(pressureJet(root,s,41,25,16));
      break;
    }
    case 205: {
      const {rect:r,mesh}=draw(21.5,25.9,1.5,1.7,.93);
      rope(r,10,0,28);disc(r,12,13,11,ink);disc(r,12,13,9,red);r(4,12,17,3,light);r(7,17,4,2,'#ffffff');
      ticks.push(()=>{mesh.position.y=s.stage?21.3+.16*Math.sin(s.time*4):26.8;});
      break;
    }
    case 206:
      for(const [x,y,n] of [[26,34,4],[64,31,2]]) {
        const {rect:r}=draw(x,y,6,2);
        for(let i=0;i<85;i++)r(i,Math.sin(i*.22)*2+3+i%7,3,i%n+1,i%3?foam:blue);
      }
      break;
    case 207:
      stripe(29,26,2);
      for(const rib of s.pads) {
        const {rect:r,mesh}=draw(rib.x,rib.y-5,4,5,.64);
        for(let i=0;i<8;i++) {
          const u=22-Math.floor(i*2.7);
          spar(r,u,i*9,64-u*2);
        }
        disc(r,32,49,10,ink);disc(r,32,49,8,gold);disc(r,32,49,6,steel);disc(r,30,51,2,foam);
        ticks.push(()=>{mesh.position.y=rib.y-2.7;});
      }
      break;
    case 208:
      cabin(6,48,26,47,7);
      for(const p of s.pads)for(const d of [-1.8,1.8])chain(p.x+d,p.base,7);
      break;
    case 209: {
      const {rect:r}=draw(49,29,2.5,3);
      rope(r,2,0,45);spar(r,0,38,40);rope(r,22,25,14);
      disc(r,24,8,4,ink);disc(r,24,8,2,light);
      for(let j=0;j<21;j++) {
        const w=Math.floor(12-j*.32);r(24-w,10+j,2*w,1,ink);
        r(26-w,10+j,2*w-4,1,j<3?light:gold);r(28-w,10+j,3,1,light);
      }
      for(let i=16;i<47;i+=2) {
        if(i>=28&&i<32)continue;
        const mark=draw(i+.5,24.76+Math.floor(((i-31)/8)**2),1,.6);
        mark.rect(0,3,4,3,oak);mark.rect(6,3,6,4,oak);
      }
      break;
    }
    case 211: {
      marker(59,18,()=>s.open);
      const wind=draw(34,25,40,7,-.28);
      for(let i=0;i<50;i++)wind.rect(i*91%612,i*39%110,5+i%21,1,foam);
      const links=chain(59,19.4,7);
      const housing=draw(60.75,26,4.8,1.6,.8).rect;
      beam(housing,6,9,65,8);
      for(const u of [10,66])wheel(housing,u,13);
      const grate=draw(62.5,18,1.3,8,.78);
      grate.rect(1,0,19,128,ink);
      for(let i=2;i<19;i+=6){
        grate.rect(i,0,4,128,steel);grate.rect(i,0,1,128,foam);
      }
      for(let y=0;y<128;y+=24)binding(grate.rect,0,y,21);
      const drift=draw(57,18.3,14,2,.8);
      for(let i=0;i<32;i++){
        const u=i*37%211,v=i*19%30;
        drift.rect(u,v,4+i%9,1,'#51bad5');drift.rect(u,v,2,1,foam);
      }
      ticks.push(()=>{
        const flow=s.open?1:-1;
        wind.mesh.position.x=34+flow*(s.time*15%4);
        drift.mesh.position.x=57+flow*(s.time*6%2);
        // The chain runs continuously. The ratchet catches at each cleared row.
        links.position.y=23+((s.gateLift*128)%8)/16;
        grate.mesh.position.y=22.11+s.gateRows;
      });
      break;
    }
    case 213: {
      const vent=draw(59.5,16.6,4,.65,.76).rect;
      vent(0,0,64,9,ink);
      for(let u=2;u<64;u+=6){vent(u,1,4,8,steel);vent(u,7,4,2,foam);}
      bubbles(59.5,17,4,8,()=>s.open);
      ticks.push(pressureJet(root,s,59.5,24.8,13));
      break;
    }
    case 214:
      cannonBattery(root,ports);
      for(const [i,x] of ports.entries()) {
        const flash=draw(x,27,2,2,-.2);
        const powder=[
          '.....r......r..','..r..ro....ro..','..or.oy...ro...',
          '...oyooy.oyo..r','r..ryyoyyyo.ro.','.royywyywyyor..',
          '...oywwwwwyo...','royywwwwwwyyyor','..oywwwwwyo....',
          '.royyywyyyyoor.','ro..oyyyroy..ro','...rooyr..or...',
          '..ro.ry...ro...','..r..o.....r...','.....r.........'
        ];
        powder.forEach((row,v)=>[...row].forEach((ch,u)=>{
          if(ch!=='.')flash.rect(1+2*u,29-2*v,2,2,ch==='r'?red:ch==='o'?gold:ch==='y'?light:'#fff');
        }));
        const ball=draw(x,27.35,1,1,.95);disc(ball.rect,8,8,7,ink);disc(ball.rect,8,8,5,steel);ball.rect(4,10,4,2,light);
        ticks.push(()=>{
          const phase=volley(s.time,i),u=s.broadsideBalls[i];
          flash.mesh.visible=phase>.25 && phase<1.13;
          const fire=phase>=1;
          flash.mesh.scale.setScalar(fire ? 1.7-(phase-1)*8 : .18+phase*.43+.08*Math.sin(phase*47));
          ball.mesh.visible=u!==undefined;
          if(u!==undefined)ball.mesh.position.x=u;
        });
      }
      for(const [i,x] of winches.entries()) {
        const raise=deckBarricade(root,x);
        ticks.push(()=>raise(s.barricadeAngle(i)));
      }
      break;
    case 215: {
      cabin(28,64,24,32,8);
      cabin(33,42,33,36,3);
      cabin(46,65,33,36,3);
      const bow=draw(26.5,31,6,3,-.4).rect;
      beam(bow,13,26,81,10);
      for(let j=0;j<30;j++){
        bow(21+j,29-j,10,1,ink);bow(24+j,29-j,5,1,oak);
      }
      binding(bow,17,25,15);
      cabin(54,61,38,43,5);
      chain(25,18,15);
      const anchor=draw(25,18,3,3,.75).rect;
      for(let i=-18;i<=18;i++) {
        const h=4+Math.floor(i*i/28);
        anchor(24+i,h,1,6,ink);anchor(24+i,h+2,1,3,steel);anchor(24+i,h+5,1,1,foam);
      }
      anchor(8,28,32,6,ink);anchor(9,30,30,2,steel);
      for(const i of [3,36])anchor(i,14,9,8,ink);
      const chart=draw(39,24,1.6,1.5,.92),r=chart.rect;
      r(0,0,25,21,ink);r(1,1,23,19,light);r(1,1,23,3,gold);
      for(let i=0;i<17;i++)r(4+i,6+i*.45,2,2,i%3?oak:light);
      for(let i=0;i<7;i++){r(14+i,11+i,2,2,red);r(14+i,17-i,2,2,red);}
      ticks.push(()=>{chart.mesh.visible=!s.open;});
      break;
    }
    case 217: {
      const rail=draw(73,24,19,19,-.5),b=rail.rect;
      for(let j=0;j<200;j++) {
        b(141-.47*j,j,160+.47*j,1,ink);b(147-.47*j,j,154+.47*j,1,j%13===0?ink:j%13===1?plank:'#512339');
      }
      for(let j=1;j<=6;j++){
        const u=45+j*29;
        for(let v=0;v<162;v+=13){
          const x=u+Math.round((162-v)*.47);
          for(let j=0;j<13;j++){
            const start=x-Math.floor(j*.47);
            b(start,v+j,6,1,ink);b(start+2,v+j,2,1,j===8?gold:oak);
          }
        }
      }
      for(const y of [134,180,193])beam(b,145-Math.floor(.47*y),y,158+Math.floor(.47*y),8);
      for(let i=0;i<4;i++){
        const u=111+i*50;
        disc(b,u,157,15,ink);disc(b,u,157,12,plank);disc(b,u,157,10,gold);disc(b,u,157,7,light);
        b(u-1,149,3,16,oak);b(u-8,156,16,2,oak);
      }
      for(const x of [91,162,243]){
        timberPost(b,x,195,68);binding(b,x-8,207,16);
        for(let j=0;j<32;j++){
          b(x-j,222+j,1,10,ink);b(x-j,224+j,1,5,oak);
        }
      }
      pennant(b,243,216,red);rope(b,44,220,53);spar(b,15,260,243);
      const lamp=draw(66.5,38.85,2,2),r=lamp.rect;
      disc(r,16,16,14,ink);disc(r,16,16,12,gold);disc(r,16,16,9,light);
      for(const x of [9,20])r(x,4,3,25,oak);
      for(const y of [2,27])r(5,y,22,3,ink);
      ticks.push(()=>lamp.mesh.scale.setScalar(1+.05*Math.sin(s.time*6)));
      break;
    }

  }
  return ()=>{for(const tick of ticks)tick();};
}
