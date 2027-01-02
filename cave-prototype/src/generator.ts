// The terrain is sampled at cell centers. The outside ring is permanent bedrock.
export const WIDTH = 100;
export const HEIGHT = 62;
export const SHELF = 26;
export const SPAWN = { x: 32.5, y: SHELF + 2.15 };
export const Material = {
  Air:0, Bedrock:1, Clay:2, Obsidian:3, Stone:4, Grass:5, Dirt:6, Sand:7, Snow:8, Foundation:9,
  Ice:10, Wood:11, Gravel:12, Tungsten:13, Crystal:14, OilShale:15, Glass:16, Granite:17, DenseObsidian:18, Starstone:19, Uraninite:20, Blaststone:21
} as const;
export const SNOW_DEPTH=.43;

// Sample an authored ridge between (column, elevation) points. The end
// column belongs to the next stretch of terrain, as with the map builders.
export function ridge(points:readonly (readonly [number,number])[],paint:(x:number,y:number)=>void) {
  for(let i=1;i<points.length;i++) {
    const [left,low]=points[i-1],[right,high]=points[i];
    for(let x=left;x<right;x++) paint(x,Math.round(low+(high-low)*(x-left)/(right-left)));
  }
}

// Each signed height paints one column up from a floor or down from a roof.
// Only use on dry terrain, before placing fluids and moving objects.
export function profile(solid:Uint8Array,left:number,base:number,heights:readonly number[],material:number) {
  heights.forEach((height,i)=>{
    const end=base+height;
    for(let y=Math.min(base,end);y<Math.max(base,end);y++)solid[left+i+y*WIDTH]=material;
  });
}
export const SANDBOX_SWAMP={left:49,right:58,bottom:24,surface:27.6};

function carveMaterialsRoom(map:Uint8Array) {
  const {left,right,bottom}=SANDBOX_SWAMP;
  const floor=29;
  for(let x=35;x<=58;x++) {
    const bank=x<left || x>=right;
    // Shallow steps at the far end of the pool give swimmers a way out.
    const ground=bank ? floor : bottom+Math.max(0,x-53);
    const top=x<40 ? Material.Snow : x<46 ? Material.Ice : x<48 || x>=56 ? Material.Gravel : Material.Stone;
    for(let y=ground;y<36;y++) map[x+y*WIDTH]=Material.Air;
    for(let y=(x>=left-1 ? bottom-1 : ground-2);y<ground;y++) map[x+y*WIDTH]=Material.Stone;
    map[x+(ground-1)*WIDTH]=top;
  }
  for(let x=48;x<=51;x++) map[x+(floor-1)*WIDTH]=Material.Wood;
}

export function generate(seed: number) {
  let state = seed >>> 0;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const map = new Uint8Array(WIDTH * HEIGHT);
  const index = (x: number, y: number) => x + WIDTH * y;
  const border = (x: number, y: number) => x < 2 || y < 2 || x >= WIDTH-2 || y >= HEIGHT-2;

  // MapJob.SmoothMap updates in place, scanning x first. Four neighbours is a tie.
  for (let x=0; x<WIDTH; x++) for (let y=0; y<HEIGHT; y++)
    map[index(x,y)] = Number(border(x,y) || random() < 0.48);
  for (let pass=0; pass<4; pass++) {
    for (let x=2; x<WIDTH-2; x++) for (let y=2; y<HEIGHT-2; y++) {
      let walls=0;
      for(let dx=-1; dx<=1; dx++) for(let dy=-1; dy<=1; dy++)
        if(dx || dy) walls+=map[index(x+dx,y+dy)];
      if(walls!==4) map[index(x,y)]=Number(walls>4);
    }
  }

  function regions(value: number) {
    const seen = new Uint8Array(map.length), result: number[][] = [];
    for(let start=0; start<map.length; start++) {
      if(seen[start] || map[start]!==value) continue;
      const cells=[start]; seen[start]=1;
      for(let k=0;k<cells.length;k++){
        const i=cells[k], x=i%WIDTH;
        for(const j of [x>0?i-1:-1,x<WIDTH-1?i+1:-1,i-WIDTH,i+WIDTH]){
          if(j<0 || j>=map.length || seen[j] || map[j]!==value) continue;
          seen[j]=1;cells.push(j);
        }
      }
      result.push(cells);
    }
    return result;
  }

  // Reserve a small starting grotto with a sloping approach on either side.
  // Place its fluid seals after passage carving so new seeds cannot drain it early.
  function grotto() {
    for(let x=3; x<=34; x++){
      const t=(x-18.5)/16;
      const floor=SHELF+(x<5?2:0)+(x>29?Math.floor((x-29)*0.63):0);
      const roof=SHELF+Math.round(4.5+5*Math.sqrt(Math.max(0,1-t*t))+1.2*Math.sin(x*.48));
      for(let y=floor; y<roof; y++) map[index(x,y)]=0;
      for(let y=floor-2; y<floor; y++) map[index(x,y)]=1;
    }
  }
  grotto();
  for(const [value,min] of [[1,35],[0,42]]) {
    for(const cells of regions(value)) if(cells.length<min)
      for(const i of cells) map[i]=1-value;
  }

  // Closest edge tiles and a radius-two Bresenham passage, as in CreatePassage.
  const rooms=regions(0).sort((a,b)=>b.length-a.length);
  const edges=rooms.map(room=>room.filter(i=>[i-1,i+1,i-WIDTH,i+WIDTH].some(j=>map[j])));
  const connected=new Set([0]);
  while(connected.size<rooms.length){
    let best=Infinity, from=0, to=0, next=0;
    for(const a of connected) for(let b=0;b<rooms.length;b++){
      if(connected.has(b)) continue;
      for(const i of edges[a]) for(const j of edges[b]){
        const dx=i%WIDTH-j%WIDTH, dy=Math.floor(i/WIDTH)-Math.floor(j/WIDTH);
        const d=dx*dx+dy*dy;
        if(d<best){best=d; from=i; to=j; next=b;}
      }
    }
    let x=from%WIDTH, y=Math.floor(from/WIDTH);
    const tx=to%WIDTH, ty=Math.floor(to/WIDTH);
    const dx=Math.abs(tx-x), dy=-Math.abs(ty-y);
    const sx=Math.sign(tx-x), sy=Math.sign(ty-y);
    let error=dx+dy;
    for(;;){
      for(let u=-2;u<=2;u++) for(let v=-2;v<=2;v++)
        if(u*u+v*v<=4 && !border(x+u,y+v)) map[index(x+u,y+v)]=0;
      if(x===tx && y===ty) break;
      const twice=2*error;
      if(twice>=dy){error+=dy;x+=sx;}
      if(twice<=dx){error+=dx;y+=sy;}
    }
    connected.add(next);
  }
  // Patch the reservoir floor and retain clay deposits in the surrounding stone.
  for(let x=3;x<30;x++) {
    for(let y=SHELF-3; y<SHELF; y++) map[index(x,y)]=1;
    for(let y=SHELF;y<SHELF+4;y++)
      map[index(x,y)] = Number(x===3 || x===14 || x===15);
    if(x>=22) for(let y=SHELF-2;y<SHELF;y++) map[index(x,y)]=0;
  }
  // Keep the walk-in ledge and spawn headroom across seeds, including when a
  // connecting passage cuts through the side of the starting chamber.
  for(let x=30;x<=34;x++){
    const floor=SHELF+Math.floor((x-29)*.63);
    for(let y=floor-2;y<floor;y++) map[index(x,y)]=1;
    for(let y=floor;y<floor+4;y++) map[index(x,y)]=0;
  }
  for(let i=0;i<map.length;i++) if(map[i]) map[i]=Material.Stone;
  for(let pocket=0;pocket<90;pocket++){
    const cx=Math.floor(random()*WIDTH), cy=Math.floor(random()*HEIGHT);
    const radius=1+Math.floor(random()*4);
    for(let y=Math.max(0,cy-radius);y<=Math.min(HEIGHT-1,cy+radius);y++)
      for(let x=Math.max(0,cx-radius);x<=Math.min(WIDTH-1,cx+radius);x++)
        if((x-cx)**2+(y-cy)**2<=radius**2 && map[index(x,y)]) map[index(x,y)]=Material.Clay;
  }
  for(let x=14;x<=15;x++) for(let y=SHELF;y<SHELF+4;y++) map[index(x,y)]=Material.Clay;
  for(let x=17;x<=20;x++) map[index(x,SHELF-1)]=Material.Sand;
  carveMaterialsRoom(map);
  for(let y=0;y<HEIGHT;y++) for(let x=0;x<WIDTH;x++)
    if(border(x,y)) map[index(x,y)]=Material.Bedrock;
  return map;
}

export function tiles(fill:number=Material.Bedrock) {
  const solid=new Uint8Array(WIDTH*HEIGHT).fill(fill);
  const water=new Float32Array(solid.length),lava=new Float32Array(solid.length);
  function rect(x0:number,y0:number,x1:number,y1:number,value:number,array:Uint8Array|Float32Array=solid) {
    for(let y=y0;y<y1;y++) array.fill(value,x0+y*WIDTH,x1+y*WIDTH);
  }
  return {layout:{solid,water,lava},rect};
}
