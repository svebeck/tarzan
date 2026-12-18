import * as T from 'three';
import {panel} from './woodland-art.ts';
import {beamX,beams,ropeHeight,screenX,stormPhase,type Grove} from './canopy.ts';


const ink='#24132a',bark='#783324',cedar='#c3652e',gold='#ffa833',bright='#fff3a6',moss='#90c53e';
export function canopyArt(root:T.Group,state:Grove) {
  const updates:((t:number)=>void)[]=[];
  const sprite=(x:number,y:number,w:number,h:number,z=.62)=>panel(root,x,y,z,w,h,16);
  function stripe(x:number,y:number,w=1){
    const {mesh,rect:r}=sprite(x,y,w,1.4,1.08);
    for(const v of [3,14]) {
      r(0,v,16*w,6,ink);r(0,v+1,16*w,4,gold);
      for(let u=0;u<16*w-3;u+=6) r(u,v+2,3,2,bright);
    }
    updates.push(()=>mesh.visible=!state.open && !state.progress);
  }
  function timber(x:number,y:number,width:number,green=false) {
    const {mesh,rect:r}=sprite(x,y,width,1,.56),w=Math.round(16*width);
    r(0,2,w,12,ink);r(2,0,w-4,16,ink);r(2,3,w-4,10,bark);
    for(let i=2;i<w-3;i+=4) {
      r(i,4+(i*3%7),3,2,cedar);
      r(i,11,4,3,green?'#47722c':cedar);r(i,13,4,2,green?moss:gold);
      if(green && i%3===0) r(i,9,2,5,'#638931');
    }
    for(const i of [5,w-10]) {
      r(i,1,6,14,ink);r(i+1,2,4,12,cedar);r(i+1,9,4,3,bright);
    }
    return mesh;
  }
  function rope(x:number,y:number,n:number){
    const {mesh,rect:r}=sprite(x,y,.38,n,-.35);
    r(0,0,6,n*16,ink);r(1,0,3,n*16,cedar);
    for(let j=0;j<n*16;j+=6) r(2,j,2,3,gold);
    return mesh;
  }
  if(state.kind==='oak') {
    stripe(73.5,35,3);
  } else if(state.kind==='cage') {
    stripe(69.5,44);
    const cage=sprite(71,51,2,2,-.12);
    for(const v of [1,26]) {
      cage.rect(0,v,32,5,ink);cage.rect(1,v+2,30,2,gold);
    }
    for(const u of [2,8,15,22,28]) cage.rect(u,5,3,22,cedar);
    const cable=rope(71,51,8);
    updates.push(()=>{cage.mesh.position.y=Math.max(44.9,52-state.progress);cable.position.y=cage.mesh.position.y+4;});
  } else if(state.kind==='branch') {
    stripe(58.5,45,3);
    const trunk=timber(60,44.82,7,true);
    trunk.geometry.translate(3.5,0,0);
    updates.push(()=>{
      trunk.visible=state.open;
      trunk.rotation.z=1.57-1.11*state.progress;
    });
  } else if(state.kind==='fox') {
    const leaves=sprite(35.5,25.72,9,.6,1.12);
    for(let i=0;i<140;i+=4) leaves.rect(i,1+i%3,5,4+i%4,i%3?moss:'#d28c26');
    const plate=timber(35.5,19.5,8);
    updates.push(()=>{leaves.mesh.visible=!state.progress;plate.material.color.setHex(state.open?0x72ffa1:0xffffff);});
    stripe(52,26,2);
  } else if(state.kind==='bridge') {
    stripe(47,44,2);
    const bridge=sprite(47.35,43.25,18,1.38,.67);
    bridge.mesh.geometry.translate(-9,0,0);
    for(const v of [0,17]) {bridge.rect(0,v,288,5,ink);bridge.rect(0,v+2,288,2,gold);}
    for(let u=1;u<288;u+=12) {bridge.rect(u,1,6,19,ink);bridge.rect(u+1,3,4,16,cedar);}
    updates.push(()=>{
      bridge.mesh.visible=!!state.progress;
      bridge.mesh.rotation.z=state.progress*Math.PI/2;
    });
  } else if(state.kind==='watch') {
    for(const x of beams){
      const cone=sprite(x,26,4,6,-.42),screen=sprite(x,26,3,3.8,.22);
      for(let j=0;j<96;j++) {
        const half=Math.floor(27-j*.26);
        cone.rect(32-half,j,2*half,1,bright);
      }
      cone.mesh.material.transparent=true;cone.mesh.material.opacity=.45;cone.mesh.material.alphaTest=0;
      cone.mesh.material.depthWrite=false;
      cone.mesh.geometry.translate(0,-3,0);cone.mesh.position.y=32;
      for(let i=0;i<48;i+=12) {
        screen.rect(i,0,12,60,ink);screen.rect(i+1,1,10,57,bark);screen.rect(i+2,3,2,54,cedar);
      }
      for(const v of [7,45]) screen.rect(1,v,46,5,gold);
      updates.push(t=>{
        const offset=beamX(x,t)-x;
        cone.mesh.rotation.z=Math.atan2(offset,6);
        cone.mesh.scale.y=Math.hypot(offset,6)/6;
        screen.mesh.position.x=screenX(x,t);
      });
    }
  } else if(state.kind==='storm'){
    const bolt=sprite(54.5,15,3,36,.75);
    for(let v=0;v<576;v+=3){
      const u=Math.round(20+Math.sin(v*.12)*7+Math.sin(v*.34)*4);
      bolt.rect(u-3,v,13,4,'#748aff');bolt.rect(u,v,6,4,'#efffff');
    }
    bolt.mesh.material.transparent=true;bolt.mesh.material.alphaTest=0;
    bolt.mesh.material.depthWrite=false;
    updates.push(t=>{
      const phase=stormPhase(t);
      bolt.mesh.visible=phase>-1.05;
      bolt.mesh.material.opacity=phase>0?.96:.18+.12*Math.sin(t*35);
    });
  } else if(state.kind==='rope') {
    const span=40;
    const cable=sprite(49,38.85,span,.32,.5);
    cable.rect(0,0,640,5,ink);cable.rect(0,2,640,2,gold);
    cable.mesh.geometry.dispose();
    cable.mesh.geometry=new T.PlaneGeometry(span,.32,48,1);
    const pos=cable.mesh.geometry.attributes.position,rest=pos.clone();
    const gauge=sprite(0,0,2,.38,1.4),bead=sprite(0,0,.32,.5,1.41);
    gauge.rect(0,0,32,6,ink);gauge.rect(2,2,28,2,'#ee6540');gauge.rect(9,2,14,2,moss);
    bead.rect(0,0,5,8,bright);
    updates.push(t=>{
      for(let i=0;i<pos.count;i++) pos.setY(i,rest.getY(i)+ropeHeight(t,49+rest.getX(i))-39);
      pos.needsUpdate=true;
      const s=state.supports[0];
      gauge.mesh.visible=bead.mesh.visible=!!(s.hearts && state.balance);
      gauge.mesh.position.set(s.x,s.y+2.2,1.4);
      bead.mesh.position.set(s.x+state.balance*.9,s.y+2.2,1.41);
    });
  } else {
    if(state.kind==='sluice') stripe(67.5,24);
    if(state.kind==='lift') {
      const basket=timber(36,25.3,3.4);
      for(const x of [40,44]) rope(x,26,22);
      updates.push(()=>basket.material.color.setHex(state.open?0x73ffaa:0xffffff));
    }
    for(const s of state.supports) {
      const log=timber(s.x,s.y-1,s.width,state.kind==='logs');
      const wheel=sprite(s.x,s.y-1.05,1,1,.66);
      for(let j=-7;j<=7;j++) {
        const d=Math.floor(Math.sqrt(49-j*j));
        wheel.rect(8-d,8+j,d*2+1,1,ink);
        if(d>2) wheel.rect(10-d,8+j,d*2-3,1,cedar);
      }
      wheel.rect(7,3,2,11,bright);wheel.rect(3,7,11,2,bright);
      updates.push(()=>{
        log.position.y=s.y-.55;
        wheel.mesh.position.y=s.y-.54;
        wheel.mesh.rotation.z=s.angle;
      });
    }
  }
  return (time:number)=>{for(const update of updates) update(time);};
}
