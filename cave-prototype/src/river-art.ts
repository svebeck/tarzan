import * as T from 'three';
import {stormFlash} from './storm-art.ts';
import {panel} from './woodland-art.ts';
import {type RiverTrial,jaws,jawGap,briars,idols,order,rootTop} from './river-trial.ts';

type Brush=ReturnType<typeof panel>['rect'];
const ink='#20182c',bronze='#99441f',gold='#ffad25',shine='#fff3a1';
const moss='#125047',leaf='#419343',lime='#b5e840',jade='#48ffcd';

function gem(r:Brush,x:number,y:number,n:number,tint:string) {
  for(let i=-n;i<=n;i++) {
    const w=n-Math.abs(i);
    r(x-w,y+i,2*w+1,1,ink);
    if(w>0)r(x-w+1,y+i,2*w-1,1,i<0?bronze:tint);
  }
  r(x-1,y+1,2,2,shine);
}

export function stoneEgg() {
  const {mesh,rect:r}=panel(new T.Group(),0,0,0,1,1,20);
  for(let i=0;i<20;i++) {
    const w=Math.round((10-i*.12)*Math.sqrt(1-((i-9)/10)**2));
    r(10-w,i,2*w,1,ink);
    r(11-w,i,2*w-2,1,i===4||i===14?gold:'#386059');
    if(w>=5)r(12-w,i,2*w-7,1,i===4||i===14?shine:'#91b086');
  }
  gem(r,10,9,5,jade);r(5,12,2,3,shine);
  return mesh;
}

function deck(r:Brush,w:number,kind:RiverTrial['pads'][number]['kind'],last:boolean) {
  const lily=kind==='lily',flower=kind==='flower',spring=kind==='spring';
  if(lily||flower||spring||kind==='orchid') {
    const colors=lily?[moss,leaf,lime]:flower?['#795698','#ffbed3','#fffadd']:
      spring?[bronze,gold,shine]:['#941855','#ff488c','#ffbeac'];
    r(4,6,w-8,6,ink);r(8,4,w-16,3,moss);
    for(let i=0;i<w-9;i+=7) {
      const v=6+Math.round(Math.cos(i*.23)*2);
      r(i+2,v-2,8,4,moss);r(i+3,v,7,2,leaf);
      r(i+3,v+1,4,1,lime);
    }
    // Layer overlapping petals with raised tips above the landing line.
    for(let i=0;i<w-5;i+=9) {
      const tip=Math.round((i-w/2)*.10);
      for(let j=0;j<10;j++) {
        const u=Math.round(i+tip*j/10),radius=j<6?j+1:10-j;
        r(u+4-radius,j+5,2*radius+1,2,ink);
        r(u+5-radius,j+5,2*radius-1,2,colors[j<4?0:j<8?1:2]);
        if(j>2 && j<8)r(u+3,j+5,2,1,colors[2]);
      }
    }
    r(1,12,w-2,1,colors[2]);
    gem(r,w/2,8,5,lily?jade:gold);
    return;
  }
  const boat=kind==='raft'||kind==='log';
  const rim=last||kind==='pan'?gold:boat?'#e79a46':'#97bc85';
  r(0,4,w,9,ink);r(3,2,w-6,3,ink);
  for(let i=1;i<w-3;i+=13) {
    const len=Math.min(12,w-i-1);
    r(i,4,len,8,boat?'#783932':'#304050');
    r(i,8,len,3,boat?'#bb6430':'#587879');
    r(i,11,len,2,rim);r(i+1,6,4,1,ink);
  }
  for(const u of [4,w-9]) {
    r(u-1,2,7,11,ink);r(u,3,5,10,bronze);r(u,6,3,7,rim);r(u,11,4,2,shine);
  }
  if(kind==='slab')for(const x of [w/4,3*w/4]) {
    r(x,5,4,4,ink);r(x+1,9,6,3,ink);
    for(let j=0;j<3;j++)r(x+1+2*j,10,1,2,shine);
  }
  if(!boat)gem(r,w/2,7,5,rim);
}

export function jungleLandmarks(root:T.Group,id:number) {
  if(id===25) {
    const {rect:r}=panel(root,14.4,29.8,.72,2,12,16);
    for(let i=0;i<190;i++) {
      const u=15+3*Math.sin(i/11);
      r(u-2,i,6,1,ink);r(u,i,3,1,leaf);
      if(i%11===2) {
        const d=i%2?1:-1;
        for(let j=0;j<7;j++){
          r(u+d*j,i-j,4,7-j,moss);
          r(u+d*j,i+3-j,3,4-Math.floor(j/2),lime);
        }
      }
    }
  }
  if(id===156) {
    const {mesh,rect:r}=panel(root,51.5,28,-.35,9,3,16);
    r(0,0,144,48,'#a2f9ff');
    mesh.material.transparent=true;mesh.material.depthWrite=false;
    mesh.material.alphaTest=0;
    return (t:number)=>{mesh.material.opacity=stormFlash(t)*.66;};
  }
  if(id!==157 && id!==34)return;
  const left=id===157;
  const motes=Array.from({length:14},()=>{
    const {mesh,rect:r}=panel(root,0,0,.7,.25,.25,16);
    r(0,1,4,2,'#61dbff');r(1,0,2,4,'#61dbff');
    r(1,1,2,2,left?'#ffffff':moss);r(0,2,2,1,'#ffffff');
    return mesh;
  });
  return (t:number)=>motes.forEach((m,i)=>{
    const phase=(i*.382+t*(left?.62:.35))%1;
    const x=left?68-5*phase:73+Math.sin(i+3*phase)*.64;
    const y=left?53.1+(.5+i%4*.19)*Math.sin(phase*Math.PI)+Math.min(0,x-65):21.25+3.7*phase;
    m.position.set(x,y,.7);m.scale.setScalar(.38+.6*Math.sin(phase*Math.PI));
  });
}

export function riverArt(root:T.Group,trial:RiverTrial) {
  const {id,pads}=trial;
  const ticks:((t:number)=>void)[]=[];
  const image=(x:number,y:number,w:number,h:number,z=.78)=>panel(root,x,y,z,w,h,16);
  function rope(x:number,y:number,length:number) {
    const {mesh,rect:r}=image(x,y,.32,length,-.2);
    r(0,0,5,length*16,ink);r(1,0,3,length*16,bronze);
    for(let i=0;i<length*16;i+=4)r(1,i,2,2,gold);
    return mesh;
  }
  function falls(x:number,y:number,w:number,h:number) {
    const {mesh,rect:r}=image(x,y,w,h,-.38);
    const width=w*16;
    for(let i=0;i<width;i+=2) {
      const ripple=Math.sin(i*.19)+Math.sin(i*.53)+.65*Math.cos(i*.07);
      const edge=Math.min(i,width-i);
      if(edge<7 && ripple<.6)continue;
      r(i,0,2,h*16,ripple<-.3?'#126064':ripple<.8?'#148582':'#13b390');
      for(let j=0;j<h*16;j+=53) {
        const offset=(i*i+17*j+i*7)%41;
        r(i,j+offset,2,8+offset,offset%3?'#26d2b7':jade);
        if(offset<12)r(i,j+offset,1,7,'#a5fff4');
      }
    }
    mesh.material.transparent=true;
    mesh.material.opacity=.72;
    if(id===150 && x===80)mesh.position.z=.7;
    mesh.material.depthWrite=false;
    mesh.material.map!.wrapT=T.RepeatWrapping;
    ticks.push(t=>{
      mesh.material.map!.offset.y=t*8/h;
      if(id===150 && x===80 && trial.open) {mesh.scale.y=(h-6)/h;mesh.position.y=y+h/2+3;}
    });
  }
  for(const [i,p] of pads.entries()) {
    const {mesh,rect:r}=image(p.x,p.y-.8,p.width,1);
    if(id===141) {
      const stem=image(p.x,19,1,16,-.1);
      for(let j=0;j<256;j++) {
        const u=6+4*Math.sin(j/21);
        stem.rect(u,j,5,1,moss);stem.rect(u+1,j,2,1,leaf);
        if(j%29===5)stem.rect(u+2,j,6,3,lime);
      }
      ticks.push(t=>{
        stem.mesh.scale.y=(p.y-19-.3)/16;
        stem.mesh.position.y=(p.y+19-.3)/2;
        stem.mesh.position.x=p.x+.09*Math.sin(t*2+i);
      });
    }
    deck(r,Math.round(p.width*16),p.kind,i===pads.length-1);
    ticks.push(t=>{
      const folding=p.timer>0 && p.hearts>0;
      mesh.position.x=p.x;
      mesh.position.y=p.y-.3+.78/7;
      mesh.scale.x=p.hearts?1:.28;
      mesh.rotation.z=folding?.035*Math.sin(t*46):0;
      mesh.material.color.setHex(folding?0xff906a:p.hearts?0xffffff:0x487578);
    });
  }
  if(id===142) {
    for(const x of briars) {
      const {rect:r}=image(x+1.5,27.18,3,1.3);
      r(0,12,48,7,ink);r(0,15,48,3,'#93202c');
      for(let i=4;i<48;i+=8)for(let k=0;k<5;k++) {
        r(i-k,k*3,2*k+1,4,ink);r(i-k+1,k*3+1,k*2,3,k<2?shine:'#ff493d');
      }
    }
  }
  if(id===143||id===147) {
    const log=id===143,x=log?33:40,y=log?33:29;
    const chains=[rope(x-(log?3:1),y,14),rope(x+(log?3:1),y,14)];
    if(!log) {
      const {mesh,rect:r}=image(x,y,2.5,2,.88);
      for(const u of [2,10,19,28,36]){r(u-1,0,4,30,ink);r(u,0,2,30,bronze);}
      for(const v of [0,26]){r(0,v,40,6,ink);r(1,v+2,38,3,gold);r(2,v+4,36,1,shine);}
      gem(r,20,27,4,'#ff4538');chains.push(mesh);
    }
    ticks.push(()=>{for(const m of chains)m.visible=!trial.open;});
  }
  if(id===144)jaws.forEach((x,i)=>{
    const {mesh,rect:r}=image(x,26,4,6);
    r(0,12,64,84,ink);r(3,14,58,82,moss);
    for(let k=0;k<64;k+=8) {
      r(k,14,6,82,leaf);r(k,16,6,2,lime);
      for(let j=0;j<4;j++)r(k+3-j,3*j,1+2*j,4,j<2?shine:'#e88748');
    }
    r(0,21,64,17,ink);gem(r,15,29,8,gold);gem(r,48,29,8,gold);
    r(0,37,64,3,bronze);r(0,40,64,2,gold);
    ticks.push(t=>{
      const h=jawGap(t,i);
      mesh.position.y=29+h+.78/7;
      mesh.material.color.setHex(h<4?0xff8050:0xffffff);
    });
  });
  if(id===145)for(const [x,y] of [[31,26],[51,29]]) {
    const {mesh,rect:r}=image(x,y-1,14,1,.97);
    r(0,4,224,10,ink);
    for(let u=0;u<222;u+=10) {
      r(u,3,9,12,'#946355');r(u+1,7,7,9,'#ffd289');r(u+1,13,6,3,'#fffada');
    }
    ticks.push(()=>{mesh.visible=x===31?!!trial.stage:trial.open;});
  }
  if(id===146) {
    const {mesh,rect:r}=image(22,25,7,5,-.14);
    for(let i=0;i<106;i++) {
      const v=70-Math.round(i*i/157);
      r(i,v,3,7,'#159396');r(i,v+6,3,2,i%8<3?shine:jade);
    }
    ticks.push(t=>{mesh.visible=!!trial.stage;mesh.position.y=27.5+.05*Math.sin(t*18);});
  }
  if(id===149)for(let i=0;i<24;i++) {
    const {mesh,rect:r}=image(24.5+i,rootTop(24+i)-1,1,1,.95);
    r(0,0,16,16,'#623131');r(0,5,16,8,'#a35731');r(0,12,16,4,leaf);
    for(let k=0;k<8;k++){r(k*2,k,3,3,bronze);r(k*2,13+k%3,3,1,lime);}
    ticks.push(()=>{mesh.visible=i<trial.stage;});
  }
  if(id===150) {
    falls(80,26,3,23);
    idols.forEach(([x,y],i)=>{
      const {mesh,rect:r}=image(x,y,2,3.8,-.25);
      r(1,0,30,58,ink);r(3,0,26,56,moss);
      for(const v of [3,31,53]){r(0,v,32,5,bronze);r(1,v+2,30,2,gold);}
      for(const u of [4,19]){r(u,20,9,7,ink);r(u+3,22,4,3,jade);}
      for(let k=0;k<=i;k++)gem(r,16+10*k-5*i,44,5,shine);
      ticks.push(()=>mesh.material.color.setHex(order.indexOf(i)<trial.stage?0x52ffcf:0xffffff));
    });
    falls(17,26,4,14);
    const {rect:r}=image(17,29,5,1.3,1.07);
    r(0,0,80,20,ink);
    order.forEach((v,i)=>{for(let k=0;k<=v;k++)gem(r,13+i*26+k*8-4*v,10,4,gold);});
  }
  if(id===151) {
    for(const [x,y] of [[25,28],[33,28],[36,32],[37,37],[43,37],[48,37],[51,34],[49,31],[45,31],[42,30],[58,37],[64,37],[65,33],[68,28]]) {
      const {mesh,rect:r}=image(x,y,.75,.75,.85);
      r(2,2,7,7,leaf);r(3,3,5,5,lime);r(4,4,3,3,shine);
      ticks.push(t=>{mesh.position.y=y+.25*Math.sin(t*3+x);mesh.scale.setScalar(.78+.27*Math.sin(t*5-x));});
    }
  }
  if(id===152)falls(38,23,13,39);
  if(id===155) {
    // A flooded trench below the boss path gives the breach bubbles a source.
    const {rect:r}=image(66,24.5,52,1.45,.94);
    for(let i=0;i<832;i+=2) {
      const bed=Math.round(7+3*Math.sin(i*.19)+3*Math.cos(i*.049)+2*Math.sin(i*.71));
      r(i,bed,2,20-bed,'#072e37');r(i,bed,2,3,'#164458');
      r(i,bed-1,2,1,'#476165');
      r(i,17+Math.sin(i/15),2,3,moss);
      if(Math.cos(i*.51)>.3)r(i,18+Math.sin(i/15),2,1,'#208473');
      if(i%34===0)r(i,18+Math.sin(i/15),5,1,jade);
    }
  }
  if(id===154) {
    const {rect:r}=image(32.5,24.32,4,.86,.95);
    deck(r,64,'pan',true);
    for(const x of [30.3,33.7,39.4,46.6]) {
      const chain=rope(x,26,23);
      if(x>35)ticks.push(()=>{chain.scale.y=(49-pads[0].y)/23;chain.position.y=(49+pads[0].y)/2;});
    }
    const beam=image(38.5,48,18,1,-.12);
    deck(beam.rect,288,'pan',true);
  }
  return (time:number)=>{for(const tick of ticks)tick(time);};
}
