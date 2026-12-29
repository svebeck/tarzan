import * as T from 'three';
import {pixelJetpack} from './emberdeep.ts';
import {jungleEnemy} from './jungle-art.ts';
import {panel} from './woodland-art.ts';

export const theft={land:.85,grab:1.55,ignite:2.08,end:3.85};
const ease=T.MathUtils.smoothstep;
export function theftScene(texture:T.Texture){
  const root=new T.Group();
  const monkey=jungleEnemy('monkey');
  root.add(monkey.group);
  const sleeping=[0,1,2].map(()=>{
    const {mesh,rect}=panel(root,0,0,1.48,.5,.5,22);
    for(const border of [1,0]){
      const color=border?'#25152e':'#ffefad';
      for(const y of [1,8])rect(1-border,y-border,9+border*2,2+border*2,color);
      for(let j=0;j<7;j++)rect(1+j-border,2+j-border,3+border*2,2+border*2,color);
    }
    return mesh;
  });
  const jet=pixelJetpack(texture);
  root.add(jet.pack);
  root.visible=false;
  return {root,update(t:number|null,x:number,y:number){
    root.visible=t!==null;
    if(t===null)return;
    root.position.set(x,y,0);
    sleeping.forEach((z,i)=>{
      const u=(t*.71+i/3)%1;
      z.visible=t<theft.ignite && u>.04;
      z.scale.setScalar(.45+.68*u);
      z.position.set(.56+.42*u,1.33+1.23*u,1.48);
    });
    // The monkey drops from the canopy, hops through the straps, then
    // the jets sputter before carrying it up past the treetops.
    const fall=ease(t,.17,theft.land);
    const hop=ease(t,1.02,theft.grab);
    const worn=ease(t,theft.grab-.15,theft.grab+.18);
    const launch=Math.max(0,t-theft.ignite-.24);
    const bob=Math.sin(Math.PI*ease(t,theft.ignite,theft.ignite+.24))*.19;
    const mx=-3.55+fall*.75+hop*1.2+launch*launch*3.4;
    const my=10*(1-fall*fall)+Math.sin(hop*Math.PI)*.72+bob+launch*launch*10;
    monkey.group.position.set(mx,my,1.18);
    monkey.walk(t);
    jet.pack.position.set(T.MathUtils.lerp(-2.04,mx-.44,worn),.05+worn*(.19+my),1.31);
    jet.update(t,t>=theft.ignite && (t<theft.ignite+.12 || launch>0),launch*5,launch*10,1.7);
  }};
}
