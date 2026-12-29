import * as T from 'three';
import {glow} from './art.ts';
import {flameSprite,flicker} from './fire-art.ts';
import {snapPixel} from './render-scale.ts';

export function lavaBurnEffect(texture:T.Texture,crate=false) {
  const group=new T.Group();
  group.visible=false;

  // Taller flames rise behind the miner. The shorter foreground fork
  // leaves the face and aiming hand readable while the player can move.
  const back=flameSprite(crate?'crate':'burn'),front=flameSprite(crate?'camp':'brazier');
  const flames=[back,front];
  for(const {mesh} of flames){
    mesh.material.transparent=true;
    mesh.material.depthWrite=false;
    mesh.material.alphaTest=.01;
    group.add(mesh);
  }
  const light=glow(texture,0xff6826,crate?1.9:2.7,crate?1.7:2.4,0,.1,-.28,.6);
  const smoke=Array.from({length:3},()=>new T.Sprite(new T.SpriteMaterial({
    map:texture,color:0x252229,transparent:true,depthWrite:false
  })));
  group.add(...smoke,light);
  return {group,dispose() {
    group.removeFromParent();
    for(const {mesh} of flames) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    light.material.dispose();
    for(const puff of smoke) puff.material.dispose();
  },update(t:number|null,x:number,y:number,liveTime?:number) {
    group.visible=t!==null || liveTime!==undefined;
    if(!group.visible) return;
    t=t ?? .29;
    const time=liveTime ?? t*1.7;
    group.position.set(snapPixel(x),snapPixel(y),1.32);
    const heat=(.62+.38*T.MathUtils.smoothstep(t,0,.15))*(1-T.MathUtils.smoothstep(t,.34,.77));
    light.material.opacity=.8*heat*flicker(time,2);
    const base=snapPixel((crate?-.45:-.64)+t*.31);
    back.mesh.position.set(0,base,crate?-.87:-.66);
    front.mesh.position.set(0,base+.09,.23);
    back.mesh.material.opacity=heat;
    front.mesh.material.opacity=heat*(liveTime===undefined?1:.86);
    back.update(time,0);
    front.update(time,3);
    const soot=T.MathUtils.smoothstep(t,.25,.68);
    smoke.forEach((puff,i)=>{
      const size=crate ? .68 : 1;
      puff.position.set(size*(i-1)*(.18+t*.29),size*(.23+t*(.65+i*.23)),-.09);
      puff.scale.setScalar(size*(.52+t*(.38+i*.19)));
      puff.material.opacity=soot*.6;
    });
  }};
}
