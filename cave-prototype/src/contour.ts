// Clockwise Unity square cases, including the joined diagonals in cases 5 and 10.
// Even slots are occupied corners, odd slots are edge midpoints.
export const ring = [[0,0],[0,.5],[0,1],[.5,1],[1,1],[1,.5],[1,0],[.5,0]] as const;
export const cases: readonly number[][] = [
  [], [1,7,0], [6,7,5], [5,6,0,1], [4,5,3], [3,4,5,7,0,1], [3,4,6,7],
  [3,4,6,0,1], [2,3,1], [2,3,7,0], [2,3,5,6,7,1], [2,3,5,6,0],
  [2,4,5,1], [2,4,5,7,0], [4,6,7,1,2], [6,0,2,4]
];

export type Vertex = {x:number; y:number; material:number};
export type Edge = [Vertex, Vertex];
export type Chunk = {faces:Vertex[][]; edges:Edge[]; version:number};
export const CHUNK_SIZE=16;

export function contour(solid:Uint8Array,width:number,height:number,x0:number,y0:number,version:number):Chunk {
  const faces:Vertex[][]=[], edges:Edge[]=[];
  for(let y=y0; y<Math.min(y0+CHUNK_SIZE,height-1); y++){
    for(let x=x0; x<Math.min(x0+CHUNK_SIZE,width-1); x++){
      const i=x+y*width, bl=solid[i], br=solid[i+1], tr=solid[i+1+width], tl=solid[i+width];
      const mask=Number(!!bl)+2*Number(!!br)+4*Number(!!tr)+8*Number(!!tl);
      if(!mask) continue;
      const materials=[bl,bl||tl,tl,tl||tr,tr,tr||br,br,br||bl];
      const slots=cases[mask];
      const polygon=slots.map(n=>({x:x+.5+ring[n][0],y:y+.5+ring[n][1],material:materials[n]}));
      faces.push(polygon);
      for(let k=0;k<slots.length;k++){
        const next=(k+1)%slots.length;
        if((slots[k]&1) && (slots[next]&1)) edges.push([polygon[k],polygon[next]]);
      }
    }
  }
  return {faces,edges,version};
}
