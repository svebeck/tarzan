import {noise} from './art.ts';
import {ART_PIXELS as S} from './render-scale.ts';
import type {ForestPlan} from './woodlands.ts';

type Paint=(x:number,y:number,width:number,height:number,color:string)=>void;

// Offset the veins in each tilted stratum to avoid a regular brick pattern.
export function rockTone(x:number,y:number,sun:number){
  const chip=noise(x>>2,y>>2);
  const u=x+y*.66+7*Math.sin(y*.079)+chip*3;
  const v=y-x*.51+6*Math.cos(x*.054)+2*Math.sin(u*.13)+chip*2;
  const row=Math.floor(v/26),seam=v-row*26;
  const span=44+noise(row,4)*62;
  const along=u+noise(row,7)*74+seam*(.4+Math.sin(u*.04));
  const column=Math.floor(along/span),split=along-column*span;
  const light=noise(column,row)*1.6+sun;
  const cut=seam<2 || split<2 ? -2 : seam>24 || split<6 ? 1 : 0;
  return Math.floor(light+cut+chip*.8+seam*.025);
}

// Pixel heights are independent of the playable floor. Only the small cuts
// through the hillside have a rear face. Keep open ravines and lakes clear.
export function forestRim({surface,shafts}:ForestPlan){
  const rim=new Int16Array(surface.length*S);
  for(let x=0;x<rim.length;x++)rim[x]=surface[Math.floor(x/S)]*S;
  for(const {left,right} of shafts??[]){
    const lip=surface[left-1]*S;
    const rise=Math.min(1.5*S,surface[right]*S-lip);
    for(let x=left*S;x<right*S;x++){
      const t=(x-left*S)/((right-left)*S);
      const notch=6+10*Math.sin(t*Math.PI)+3*Math.sin(x*.31)+noise(x>>2,4)*4;
      rim[x]=Math.round(lip+rise*t*t-notch);
    }
  }
  return rim;
}

const rock=['#150f1e','#211525','#2a1a2c','#332032','#402636','#512e38','#63383b','#784437','#985534'];
export function forestWall(paint:Paint,plan:ForestPlan){
  const rim=forestRim(plan);
  // Paint in short runs on the static background. Vary the exposed sides
  // of cliffs too, where a horizontal tunnel opens onto the forest.
  const ceiling=Math.max(...plan.surface)*S;
  for(let y=0;y<ceiling;y+=2){
    let start=0,last='';
    const reach=Math.round(8+5*Math.sin(y*.083)+2*Math.cos(y*.21)+noise(5,y>>2)*3);
    for(let x=0;x<rim.length;x+=2){
      const depth=rim[x]-y;
      let ink='';
      if(depth>0){
        const light=Math.max(0,1-depth/(S*3));
        const tone=rockTone(x,y,.5+light*3.4);
        ink=rock[depth<=3 ? 7 : Math.min(8,Math.max(0,tone))];
      }else{
        // Ease the dark crags out from behind tall cliffs below the
        // walkable lip. Keep the top free of apparent extra landings.
        for(let d=reach;d>0;d-=3){
          if(rim[x-d]>y+S+d*2 || rim[x+d]>y+S+d*2){
            ink=rock[Math.max(0,rockTone(x,y,.8))];
            break;
          }
        }
      }
      if(ink!==last){
        if(last)paint(start,y,x-start,2,last);
        start=x;last=ink;
      }
    }
    if(last)paint(start,y,rim.length-start,2,last);
  }
  for(let x=0;x<rim.length;x+=6){
    if(noise(x,9)>.19 || !rim[x])continue;
    let u=x;
    for(let j=0;j<32+noise(x,11)*132;j++){
      const y=rim[x]-j-1,w=Math.max(1,Math.floor(8-j*.09));
      u+=Math.sin(j*.1+x)*.58;
      const a=Math.round(u);
      if(y<0 || a<0 || a+w>=rim.length || rim[a]<=y || rim[a+w]<=y)break;
      paint(a,y,w,1,'#190f20');
      if(w>1)paint(a,y,1,1,'#5a3031');
    }
  }
}
