import * as T from 'three';

// Stretch the painted streaks progressively down the sheet. The mesh stays
// pinned at both ends, only the texture scrolls. Built once per outlet.
export function fallingSheet(mesh:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>){
  const {width,height}=mesh.geometry.parameters;
  mesh.geometry.dispose();
  const geometry=mesh.geometry=new T.PlaneGeometry(width,height,1,24);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const distance=1-uv.getY(i);
    uv.setY(i,1-(Math.sqrt(1+8*distance)-1)/2);
  }
  const map=mesh.material.map!;
  map.wrapT=T.RepeatWrapping;
  const pixels=map.image.height;
  return (time:number,speed:number)=>{
    map.offset.y=(Math.floor(time*speed*pixels/height)%pixels)/pixels;
  };
}
