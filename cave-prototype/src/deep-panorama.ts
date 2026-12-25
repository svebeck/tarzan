import * as T from 'three';

// Three distant paintings share a texture and the cave camera. Rasterize
// edges on whole rows so even the thinnest ice faces keep their silhouettes.
export function deepPanorama(){
  const canvas=document.createElement('canvas'),w=480,h=270;
  canvas.width=w;canvas.height=3*h;
  const c=canvas.getContext('2d')!;
  function panel(row:number,sky:string,mist:string){
    c.setTransform(1,0,0,1,0,h*row);
    const haze=c.createRadialGradient(241,147,5,241,147,243);
    haze.addColorStop(0,mist);haze.addColorStop(1,sky);
    c.fillStyle=haze;c.fillRect(0,0,w,h);
  }
  function block(x:number,y:number,a:number,b:number,color:string){
    const t=Math.max(0,Math.round(y));
    c.fillStyle=color;
    c.fillRect(Math.round(x),t,Math.round(a),Math.max(0,Math.min(h,Math.round(y+b))-t));
  }
  function shard(x:number,y:number,size:number,lean:number,colors:string[]){
    for(let i=0;i<size;i++){
      const axis=x+i*lean;
      const left=Math.round(axis-Math.min(i*.72,size*.13));
      const right=Math.round(axis+Math.min(i*.54,size*.1));
      const seam=Math.round(axis-Math.min(i*.12,size*.04));
      block(left,y+i,right-left+1,1,colors[0]);
      block(left,y+i,seam-left,1,colors[1]);
      // The tip joins each face on a different diagonal.
      if(i<size*.32){
        const cut=Math.round(axis-.04*size+(size*.32-i)*.65);
        block(left,y+i,Math.min(seam,cut)-left,1,colors[2]);
        block(seam,y+i,Math.max(0,Math.min(right,cut)-seam),1,colors[1]);
      }
      if(i<size*.58)block(seam,y+i,1,1,colors[2]);
      if(i>size*.18 && i<size*.71){
        block(left,y+i,1,1,colors[2]);
        block(left+3,y+i,1,1,colors[0]);
        if(i%53<31)block(left+6,y+i,2,1,colors[0]);
        const streak=Math.floor((i-size*.32)*.68);
        for(const offset of [1,5,6,36,38,47]){
          const a=seam+offset-streak;
          if(a>=left && a<seam)block(a,y+i,1,1,colors[2]);
        }
      }
    }
  }

  // Ice ridges. Long broken facets catch light from a fissure beyond
  // the ice, with just a few isolated glints in the open space.
  panel(0,'#100e29','#5176ad');
  for(const [x,y,size,lean] of [[46,33,258,.12],[105,94,199,-.24],[163,9,274,-.14],
    [223,123,170,-.29],[258,85,200,.12],[306,57,226,.23],[395,10,285,-.13],[441,82,190,-.2]]){
    shard(x,y,size,lean,['#202450','#344678','#6597bf']);
  }
  for(const [x,y,size,lean] of [[-8,20,284,.25],[118,64,234,-.29],[101,156,132,.36],
    [200,150,155,-.34],[266,205,93,.13],[348,85,201,.33],[462,39,233,-.14],[450,122,158,-.51]]){
    shard(x,y,size,lean,['#101332','#1d2852','#4084a5']);
    shard(x+9,y+size*.37,Math.ceil(size*.72),lean+.14,['#10122e','#192047','#2b4a75']);
  }
  for(let i=0;i<45;i++){
    const x=(i*149)%w;
    shard(x,Math.round(230+24*Math.sin(x/47)-i%6*5),115,(i%7-3)*.17,['#0d1029','#1a1b40','#373e74']);
  }
  for(let i=0;i<94;i++){
    const x=(i*173)%w,y=(i*i*23+39*i)%h;
    block(x,y,1,1,'#769adb');
    if(i%11===1){block(x-1,y,3,1,'#5589c3');block(x,y-2,1,5,'#79bbdc');block(x,y,1,1,'#cbfff9');}
  }

  // The old flood plain, with gaps where the aqueduct has washed away.
  panel(1,'#0c1429','#31848a');
  function arcade(left:number,top:number,n:number,span:number,stone:string,lit:string){
    for(let i=0;i<n;i++){
      const x=left+i*span;
      block(x,top,span,7,stone);
      block(x,top,span-2,1,lit);
      for(let j=0;j<span;j+=9)block(x+j,top+2,1,3,lit);
      for(let j=0;j<span;j++){
        const d=Math.abs(2*j/span-1);
        if(d<.77){
          const dy=span*.48*(1-Math.sqrt(1-(d/.77)**2));
          block(x+j,top+7,1,dy,stone);
          block(x+j,top+5+dy,1,1,lit);
        }
        else block(x+j,top+7,1,h,stone);
        if(j>=3 && j<span-3 && (j*j+13*i)%19<8){
          const height=(j*17+i*7)%6;
          block(x+j,top-height,1,height,stone);
        }
      }
      block(x-1,top+7+span*.32,span*.15,3,stone);
      block(x+span*.89,top+7+span*.32,1,150,lit);
      for(let y=top+8+span*.32;y<h;y+=17){
        block(x+span*.87,y,span*.26,1,lit);
        block(x+span*.87,y+1,span*.26,2,stone);
      }
    }
  }
  arcade(0,102,9,56,'#153e51','#347480');
  for(const [x,y,s] of [[82,57,42],[156,76,23],[365,26,53],[279,77,24]]){
    block(x,y,s,144,'#143347');block(x-3,y,s+6,5,'#102b40');
    for(let i=0;i<s-4;i+=9)block(x+i,y-5,5,5,'#102b40');
    for(let i=6;i<s-5;i+=8){
      block(x+i,y+14,4,22,'#0d2136');block(x+i,y+17,1,16,'#337480');
    }
    block(x-2,y+41,s+4,3,'#0b2335');block(x-2,y+41,s+4,1,'#234758');
  }
  arcade(-3,142,3,65,'#0a1e31','#205161');
  arcade(277,128,4,72,'#0a1e31','#205161');
  arcade(32,215,5,90,'#09162a','#1d394e');
  for(const x of [115,119,283,317,320,398]){
    const top=x<200?142:128;
    block(x,top,2,150,'#277682');block(x,top,1,99,'#4ba2a2');
    for(let i=1;i<=5;i++)block(x-2,top+(i*29+x)%103,1,3+i,'#30868c');
  }
  for(let i=0;i<84;i++)block((i*73)%w,(i*i*27+13*i)%h,1,1,'#589496');

  // A canopy hanging upside down, with the remains of lamplit dwellings
  // in the far roots. Avoid straight bands that could read as platforms.
  panel(2,'#0c1222','#427465');
  function root(x:number,y:number,len:number,thick:number,sway:number,bark:string,rim:string){
    for(let i=0;i<len;i++){
      const t=i/len,u=x+sway*(Math.sin(t*5+x)-Math.sin(x));
      const size=Math.ceil(thick*(1-t)*(1-t*.6));
      block(u,y+i,size,1,bark);
      if(size>4)block(u+size-2,y+i,2,1,rim);
      if(size>12)block(u+size*.6+2*Math.sin(i/15),y+i,2,1,rim);
      if(size>16){
        for(let j=0;j<3;j++){
          const v=u+size*(.15+j*.3)+Math.sin(i/14+j*3)*2;
          if((i+j*7)%34<29)block(v,y+i,1,1,rim);
        }
      }
      if(size>3 && (i+x)%47===0){
        for(let k=0;k<8;k++){
          block(u+size+k-1,y+i+k,1,1+Math.min(k,7-k),rim);
          block(u+size-k+2,y+i+5+k,1,1+Math.min(k,7-k),rim);
        }
      }
    }
  }
  for(const [x,n,r] of [[16,370,54],[111,229,34],[143,94,24],[176,336,43],[232,128,19],
    [264,86,17],[337,320,41],[372,137,19],[427,327,65]]){
    root(x,0,n,r,15,'#152c32','#24463d');
    root(x-3,0,n*.83,6,9,'#122832','#23463c');
  }
  for(const [x,y] of [[150,89],[172,146],[248,67],[313,139],[353,81],[104,173]]){
    block(x-5,0,1,y,'#14212b');block(x+8,0,1,y,'#14212b');block(x-8,y,21,14,'#101929');
    for(let i=0;i<12;i++)block(x-i,y-12+i,5+i*2,1,'#14232a');
    for(const j of [-3,4]){
      block(x+j,y+3,3,5,'#b4673b');block(x+j,y+6,3,2,'#efa355');
      block(x+j,y+5,3,1,'#14212b');
    }
    block(x-9,y+13,24,3,'#101522');
    root(x,y+15,69,4,3,'#0d1b25','#203a32');
  }
  for(const [x,n,r] of [[22,383,82],[64,230,41],[91,126,17],[299,58,14],[388,315,38],[413,198,23],[460,443,55]]){
    root(x,-10,n,r,19,'#09141f','#172a2a');
    root(x+15,0,n,7,-9,'#0b1924','#18302c');
  }
  for(let i=0;i<154;i++)block((i*73)%w,(i*i*27+13*i)%h,1+i%2,1,i%4?'#468670':'#f6c074');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;map.magFilter=map.minFilter=T.NearestFilter;
  return map;
}
