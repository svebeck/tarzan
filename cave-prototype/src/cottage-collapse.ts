import * as T from 'three';
import {noise} from './art.ts';
import {dirtRelease,ease,morningReply,shaftX,walkAt} from './cottage.ts';
import {pixelMap} from './pixel-sheet.ts';
import {ART_PIXELS as px,CAMERA_DISTANCE,CAMERA_LIFT} from './render-scale.ts';

const left=120, width=50, height=14;
function surface(w:number,h:number){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const ctx=c.getContext('2d')!;
  ctx.imageSmoothingEnabled=false;
  return ctx;
}

// Cut the same earth used by the terrain into interlocking clods. Distort
// the grid before partitioning so each pixel belongs to exactly one clod.
function debris(earth:T.DataTexture){
  const {data,width:w,height:h}=earth.image;
  const cols=Math.ceil(width*px/24)+2,rows=Math.ceil(height*px/18)+2;
  const atlas=surface(cols*42,rows*32);
  const pixels=atlas.createImageData(atlas.canvas.width,atlas.canvas.height);
  const parts=Array.from({length:cols*rows},(_,id)=>{
    const row=Math.floor(id/cols),col=id%cols;
    const u=(col-1)*24+12-(row%2)*12,v=(row-1)*18+9;
    const x=left+u/px,depth=v/px-1;
    return {u,v,sx:col*42,sy:row*32,visible:false,drift:noise(id,2)*2-1,
      seed:noise(id,7),at:dirtRelease(x,depth,noise(id,5))};
  });
  for(let u=0;u<width*px;u++){
    const x=left+u/px;
    // The buried door's upper hinge is set just below the turf, left of the boards.
    const lip=x>shaftX-2.25 && x<shaftX+1.09 ? px : Math.round(2*px+4*Math.sin(u*.092)+2*Math.sin(u*.31)+2*noise(u,1));
    for(let v=lip;v<height*px;v++){
      const row=1+Math.floor((v+3*Math.sin(u*.23+v*.03)+2*Math.sin(u*.09)+2*noise(u,v))/18);
      const col=1+Math.floor((u+(row%2)*12+5*Math.sin(v*.22+row)+3*Math.sin(v*.47)+noise(v,u))/24);
      const p=parts[row*cols+col];
      p.visible=true;
      const i=4*((h-1-v%h)*w+u%w);
      const j=4*((v-p.v+16+p.sy)*atlas.canvas.width+u-p.u+21+p.sx);
      const shade=(.53+.17*Math.sin(v*.05+u*.009)**2)*(1-.55*ease(v,32,220))*(.53+.47*ease(v,lip,lip+13));
      pixels.data[j]=data[i]*shade;
      pixels.data[j+1]=data[i+1]*shade;
      pixels.data[j+2]=data[i+2]*shade+14;
      pixels.data[j+3]=255;
    }
  }
  // Light the newly exposed edges only after a piece breaks away.
  const cracked=atlas.createImageData(pixels.width,pixels.height);
  cracked.data.set(pixels.data);
  const stride=4*pixels.width;
  for(let i=0;i<cracked.data.length;i+=4){
    if(!pixels.data[i+3])continue;
    const edge=!pixels.data[i-stride+3] ? 1 : !pixels.data[i+stride+3] ? -1 : 0;
    cracked.data[i]+=edge*48;
    cracked.data[i+1]+=edge*28;
    cracked.data[i+2]+=edge*13;
  }
  const broken=surface(pixels.width,pixels.height);
  broken.putImageData(cracked,0,0);
  atlas.putImageData(pixels,0,0);
  return {atlas:atlas.canvas,broken:broken.canvas,parts:parts.filter(p=>p.visible)};
}

function makeCollapse(root:T.Group,earth:T.DataTexture){
  const {atlas,broken,parts}=debris(earth);
  const c=surface(width*px,height*px),dust=surface(48,48);
  for(let i=0;i<13;i++){
    const x=12+24*noise(i,5),y=12+24*noise(i,6);
    const g=dust.createRadialGradient(x,y,0,x,y,12);
    g.addColorStop(0,'#e7b08ca0');g.addColorStop(1,'#98634c00');
    dust.fillStyle=g;dust.fillRect(0,0,48,48);
  }
  const map=pixelMap(new T.CanvasTexture(c.canvas));
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  const z=2.4;
  mesh.position.set(left+width/2,1-height/2+z*CAMERA_LIFT/CAMERA_DISTANCE,z);
  mesh.renderOrder=3;
  root.add(mesh);
  let drawn=false;
  return {
    draw(t:number){
      if(drawn && t<morningReply)return;
      drawn=true;
      c.clearRect(0,0,c.canvas.width,c.canvas.height);
      for(const {u,v,sx,sy,drift,at,seed} of parts){
        const a=t-at;
        if(a>.89)continue;
        if(a<0){
          const jolt=t>=morningReply && a>-.24 ? Math.round(2*drift*Math.sin(52*a)) : 0;
          c.drawImage(atlas,sx,sy,42,32,u-21+jolt,v-16,42,32);
          continue;
        }
        c.save();
        c.translate(Math.round(u+drift*a*47),Math.round(v+360*a*a-seed*a*39));
        c.rotate(Math.round(a*drift*28)*Math.PI/16);
        c.globalAlpha=1-ease(a,.29,.87);
        c.drawImage(broken,sx,sy,42,32,-21,-16,42,32);
        c.restore();
        c.fillStyle=seed>.6?'#d18a58':'#6c3634';
        c.fillRect(Math.round(u-drift*a*62),Math.round(v+254*a*a-60*a),3,3);
      }
      for(const {u,v,drift,at,seed} of parts){
        const a=t-at;
        if(a<0 || a>1.82)continue;
        const size=Math.round(23+seed*22+44*ease(a,0,1.3));
        c.globalAlpha=.3*ease(a,0,.29)*(1-ease(a,.3,1.82));
        c.drawImage(dust.canvas,Math.round(u+drift*a*25-size/2),Math.round(v-a*(16+seed*22)-size/2),size,size);
      }
      c.globalAlpha=1;
      map.needsUpdate=true;
    },
    dispose(){
      root.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();map.dispose();
    }
  };
}

// A foreground cross-section only. The mine, its collisions and its fog
// of war stay unchanged. No canvas is needed when resuming a saved game.
export function cottageCollapse(root:T.Group,earth:T.DataTexture){
  let scene:ReturnType<typeof makeCollapse>|undefined;
  return (t:number|null)=>{
    if(t===null || t>=walkAt){
      scene?.dispose();scene=undefined;
      return;
    }
    scene??=makeCollapse(root,earth);
    scene.draw(t);
  };
}
