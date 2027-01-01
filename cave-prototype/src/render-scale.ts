import type { Object3D, OrthographicCamera } from 'three';

export const CAMERA_LIFT=5;
export const CAMERA_DISTANCE=35;
const CAMERA_COS=CAMERA_DISTANCE/Math.hypot(CAMERA_DISTANCE,CAMERA_LIFT);
export const ART_PIXELS=22;

export function snapPixel(value:number) {
  return Math.round(value*ART_PIXELS)/ART_PIXELS;
}

// Move the entire posed rig together. Rounding each joint independently
// would pull hands off tools and open seams between moving limbs.
export function snapActor({position:p}:Object3D) {
  const tilt=p.z*CAMERA_LIFT/CAMERA_DISTANCE;
  p.x=snapPixel(p.x);
  p.y=snapPixel(p.y-tilt)+tilt;
}

// The clearance check already accounts for facing. Rotate the load about
// the snapped actor pivot without applying the actor's mirror a second time.
export function poseCarry(actor:Object3D,grips:Object3D,dx:number,dy:number,spinning:boolean,crate?:Object3D,lift=0) {
  grips.position.set(dx,dy,0);
  if(spinning)grips.position.applyQuaternion(actor.quaternion);
  grips.position.add(actor.position);
  grips.position.z=1.48;
  grips.rotation.z=spinning ? actor.rotation.z : 0;
  if(crate){
    crate.position.set(grips.position.x,grips.position.y,1.20);
    crate.rotation.z=grips.rotation.z;
    if(lift)crate.translateY(lift);
  }
}

// Keep the look offset separate from follow inertia and scripted camera targets.
export class CameraPeek {
  private held=0;
  private amount=0;

  reset(){
    this.held=this.amount=0;
  }

  update(vertical:number,dt:number){
    // Brief inputs for rolling or adjusting aim should leave the view still.
    if(!vertical || vertical*this.held<0)this.held=0;
    this.held+=vertical*dt;
    const target=Math.abs(this.held)>.18 ? vertical : 0;
    this.amount+=(target-this.amount)*(1-Math.exp(-dt*8));
  }

  offset(halfHeight:number,heroY:number,focusY:number,floor:number,ceiling:number){
    // Normal framing already shows more overhead. Leave space for the HUD
    // and never push a fast-moving hero farther towards the edge of the view.
    if(this.amount>0){
      const room=Math.min(ceiling,heroY+halfHeight-2.7)-focusY;
      return Math.min(Math.max(0,room),this.amount*halfHeight*.25);
    }
    const room=focusY-Math.max(floor,heroY-halfHeight+2);
    return -Math.min(Math.max(0,room),-this.amount*halfHeight*.38);
  }
}

export function positionPixelCamera(camera:OrthographicCamera,center:number,focusY:number) {
  // Keep the fractional follow position for the next frame.
  const x=snapPixel(center),y=snapPixel(focusY);
  camera.position.set(x,y+CAMERA_LIFT,CAMERA_DISTANCE);
  camera.lookAt(x,y,0);
  camera.updateMatrixWorld();
}

export function resizePixelCamera(camera:OrthographicCamera,aspect:number,minHalfWidth=0) {
  const height=Math.max(5.75,Math.min(7.6,12.1/aspect),Math.min(11,minHalfWidth/aspect));
  // Even buffer dimensions put the view center on a pixel boundary. Derive
  // the frustum from that exact buffer, compensating for the tilted Y axis.
  const columns=Math.max(1,Math.round(height*aspect*ART_PIXELS));
  const rows=Math.round(height*ART_PIXELS);
  const halfWidth=columns/ART_PIXELS,halfHeight=rows/ART_PIXELS;
  const top=halfHeight*CAMERA_COS;
  Object.assign(camera,{left:-halfWidth,right:halfWidth,top,bottom:-top});
  camera.updateProjectionMatrix();
  return {width:2*columns,height:2*rows,halfWidth,halfHeight};
}

// Only the WebGL buffer changes size. The HUD, camera and pointer use CSS pixels.
export class RenderScale {
  private scale = 1;
  private elapsed = 0;
  private longest = 0;
  private frames = 0;
  private slowWindows = 0;
  private fastWindows = 0;

  pixelRatio(width:number, height:number, dpr:number) {
    const full = Math.min(dpr, 2, Math.sqrt(1920*1080/(width*height)));
    const floor = Math.min(full, 320/Math.min(width,height));
    return Math.max(floor, full*this.scale);
  }

  // Measure real callback intervals, before the physics catch-up limit.
  sample(ms:number) {
    if(ms<=0 || ms>500) {
      this.elapsed=this.frames=this.longest=this.fastWindows=this.slowWindows=0;
      return false;
    }
    this.elapsed+=ms;
    this.longest=Math.max(this.longest,ms);
    this.frames++;
    // Drop a single stall (shader compilation, resize or GC) from each sample.
    if(this.elapsed-this.longest<500 || this.frames<4) return false;
    const fps=1000*(this.frames-1)/(this.elapsed-this.longest);
    this.elapsed=this.frames=this.longest=0;
    const previous=this.scale;
    this.slowWindows=fps<36 ? this.slowWindows+1 : 0;
    this.fastWindows=fps>50 ? this.fastWindows+1 : 0;
    if(fps<22 || this.slowWindows>=2) {
      this.scale=Math.max(.5,this.scale-(fps<22 ? .35 : .15));
      this.slowWindows=0;
    }
    // Recover gradually so a single fast window doesn't undo a reduction.
    if(this.fastWindows>=5) {
      this.scale=Math.min(1,this.scale+.1);
      this.fastWindows=0;
    }
    return this.scale!==previous;
  }
}
