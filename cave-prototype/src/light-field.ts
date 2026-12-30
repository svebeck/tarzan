import {snapPixel} from './render-scale.ts';
import type {Cave} from './cave.ts';
type Terrain=Pick<Cave,'solid'|'width'|'height'>;

// Keep the ambient halo and the shadowed headlamp in sync during descent.
export const lampRadiusScale=1.15;

// The beam catches the first face. Keep a softer fill in the same mass
// of rock so nearby seams stay readable, stopping at the next air pocket.
export function visibility(cave:Terrain,x:number,y:number,dx:number,dy:number,distance:number){
  let col=Math.floor(x),row=Math.floor(y);
  const sx=dx<0 ? -1 : 1,sy=dy<0 ? -1 : 1;
  const stepX=dx ? Math.abs(1/dx) : Infinity,stepY=dy ? Math.abs(1/dy) : Infinity;
  let tx=(sx>0 ? col+1-x : x-col)*stepX,ty=(sy>0 ? row+1-y : y-row)*stepY;
  let fill=0;
  while(tx<1 || ty<1){
    const t=Math.min(tx,ty);
    if(tx<=ty){col+=sx;tx+=stepX;}
    else {row+=sy;ty+=stepY;}
    if(col<0 || row<0 || col>=cave.width || row>=cave.height)return 0;
    if(!cave.solid[row*cave.width+col]){
      if(fill)return 0;
    }else if(!fill){
      const penetration=(1-t)*distance;
      fill=.58/(1+.075*penetration*penetration);
      const face=1-penetration*penetration;
      if(face>=fill)return face;
    }
  }
  return fill || 1;
}

const centerFirst=[1,0,2];

// A small light map independent of screen resolution. Snap it to the world
// grid. Separate lamp, fire, bioluminescence and lava into RGBA so walking
// only retraces the lamp and each source keeps its own colour.
export class LightField {
  readonly width=256;
  readonly height=160;
  readonly data=new Uint8Array(this.width*this.height*4);
  left=0;
  bottom=0;
  scale=8;
  private terrain?:Terrain;
  private revision=-1;
  private lampX=NaN;
  private lampY=NaN;
  private sources:number[]=[];
  private count=0;
  private changed=false;

  begin(cave:Cave,cx:number,cy:number,halfWidth:number,halfHeight:number){
    const scale=Math.min(8,(this.width-8)/(2*halfWidth),(this.height-8)/(2*halfHeight));
    const reset=cave!==this.terrain || this.revision!==cave.revision || scale!==this.scale ||
      cx-halfWidth<this.left+1/scale || cy-halfHeight<this.bottom+1/scale ||
      cx+halfWidth>this.left+(this.width-1)/scale || cy+halfHeight>this.bottom+(this.height-1)/scale;
    if(reset){
      this.left=(Math.floor(cx*scale)-this.width/2)/scale;
      this.bottom=(Math.floor(cy*scale)-this.height/2)/scale;
      this.scale=scale;
      this.terrain=cave;
      this.revision=cave.revision;
      this.lampX=NaN;
    }
    this.changed ||= reset;
    this.count=0;
  }
  fire(x:number,y:number,radius=6.5){this.source(x,y,radius,1);}
  cool(x:number,y:number,radius:number){this.source(x,y,radius,2);}

  // A single emitter inside each occupied 3x2 block keeps broad pools cheap.
  // Prefer the exposed surface. Anchor blocks to terrain, never to the camera.
  molten(cave:Cave){
    const {lava,solid,width:w,height:h}=cave;
    const minX=Math.max(0,3*Math.floor((this.left-5)/3));
    const minY=Math.max(0,2*Math.floor((this.bottom-5)/2));
    const maxX=Math.min(w,this.left+this.width/this.scale+5);
    const maxY=Math.min(h,this.bottom+this.height/this.scale+5);
    for(let y=minY;y<maxY;y+=2){
      block:for(let x=minX;x<maxX;x+=3){
        for(let v=Math.min(y+1,h-1);v>=y;v--){
          for(const d of centerFirst){
            const u=x+d,i=u+v*w;
            if(u>=w || solid[i] || lava[i]<.08)continue;
            this.source(u+.5,v+Math.min(.8,Math.round(lava[i]*8)*.1),5,3);
            continue block;
          }
        }
      }
    }
  }
  private source(x:number,y:number,radius:number,channel:number){
    if(x+radius<this.left || x-radius>this.left+this.width/this.scale ||
       y+radius<this.bottom || y-radius>this.bottom+this.height/this.scale)return;
    const i=this.count,s=this.sources;
    if(s[i]!==x || s[i+1]!==y || s[i+2]!==radius || s[i+3]!==channel)this.changed=true;
    s[i]=x;s[i+1]=y;s[i+2]=radius;s[i+3]=channel;
    this.count+=4;
  }
  update(x:number,y:number){
    const s=this.sources;
    const redraw=this.changed || s.length!==this.count;
    s.length=this.count;
    this.changed=false;
    if(redraw){
      for(let i=1;i<this.data.length;i+=4)this.data[i]=this.data[i+1]=this.data[i+2]=0;
      for(let i=0;i<this.count;i+=4)this.paint(s[i],s[i+1],s[i+2],s[i+3]);
    }
    x=snapPixel(x);y=snapPixel(y);
    if(this.lampX===x && this.lampY===y)return redraw;
    this.lampX=x;this.lampY=y;
    for(let i=0;i<this.data.length;i+=4)this.data[i]=0;
    this.paint(x,y,7*lampRadiusScale,0);
    return true;
  }
  private paint(x:number,y:number,radius:number,channel:number){
    const {left,bottom,scale,width,height,data}=this;
    const minX=Math.max(0,Math.floor((x-radius-left)*scale));
    const maxX=Math.min(width,Math.ceil((x+radius-left)*scale));
    const minY=Math.max(0,Math.floor((y-radius-bottom)*scale));
    const maxY=Math.min(height,Math.ceil((y+radius-bottom)*scale));
    for(let j=minY;j<maxY;j++){
      const dy=bottom+(j+.5)/scale-y;
      for(let i=minX;i<maxX;i++){
        const dx=left+(i+.5)/scale-x;
        const r2=dx*dx+dy*dy;
        if(r2>=radius*radius)continue;
        const r=Math.sqrt(r2);
        const t=Math.max(0,(r/radius-.29)/.71);
        const light=(1-t*t*(3-2*t))*visibility(this.terrain!,x,y,dx,dy,r);
        const index=(j*width+i)*4+channel;
        data[index]=Math.max(data[index],Math.round(255*light));
      }
    }
  }
}
