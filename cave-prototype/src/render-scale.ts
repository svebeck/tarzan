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
