import {mountainStops, regions, regionIndex} from './atlas.ts';
import {ENTRY} from './upper-castle.ts';
import {FIRST_MOUNTAIN_CHAPTER, type StorySave} from './story.ts';

type Point={x:number;y:number};
type Bend=[number,number];

// Each row traces the terrain between two consecutive stops in the panorama.
// Round the bends, keeping the endpoints exactly on the clickable landmarks.
function trail(stops:Point[],bends:Bend[][]) {
  const points=[{x:stops[0].x,y:stops[0].y,distance:0}];
  const distances=[0];
  const between=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  for(const [i,row] of bends.entries()) {
    let line=[stops[i],...row.map(([x,y])=>({x,y})),stops[i+1]];
    for(let n=0;n<2;n++) {
      const curve=[line[0]];
      for(let j=1;j<line.length;j++) {
        curve.push(between(line[j-1],line[j],.25),between(line[j-1],line[j],.75));
      }
      curve.push(line.at(-1)!);
      line=curve;
    }
    for(const p of line.slice(1)) {
      const last=points.at(-1)!;
      const length=Math.hypot((p.x-last.x)*16/9,p.y-last.y);
      points.push({x:p.x,y:p.y,distance:last.distance+length});
    }
    distances.push(points.at(-1)!.distance);
  }
  // Stroke, travelling light and boots all sample the same distance along the trail.
  function at(distance:number) {
    const i=points.findIndex(p=>p.distance>=distance);
    if(i===-1) return stops.at(-1)!;
    if(i===0) return stops[0];
    const a=points[i-1],b=points[i];
    return between(a,b,(distance-a.distance)/(b.distance-a.distance));
  }
  return {stops,points,distances,at};
}

export const worldTrail=trail(regions,[
  // Down the switchbacks to the purple arch, then up the east scaffold.
  [[15,59],[15,63],[12,68],[9,69],[9,72],[7,75],[4.5,75],[5,79],[8,82],[9,85]],
  [[17,88],[20,85],[21,78],[19,70],[16,67],[17,61],[19,55],[22,55],[22,51],[20,49],[23,46],[24,42]],
  // Rope bridge, jungle steps, canopy walk.
  [[31,38],[33,34],[32,27],[33,23],[36,25],[38,25],[42,23],[45,22],[48,25],[49,35],[50,44]],
  [[59,44],[61,49],[66,52],[69,51],[71,52],[72,42],[74,44]],
  // Down to the dunes, around the oasis, then sail up the east coast.
  [[81,47],[79,52],[72,55],[69,61],[62,63],[61,69],[59,72]],
  [[58,77],[63,81],[70,79],[72,76],[75,78]],
  [[85,79],[91,83],[96,81],[98,73],[97,68],[92,66],[89,61],[90,56],[96,55],[99,54],[99,30],[95,27]]
]);

export const mountainTrail=trail(mountainStops,[
  [[20,32],[18,38],[16,39]],
  [[14,39],[16,39],[13,44],[11,48],[14,49]],
  [[21,51],[24,50],[28,48]],
  [[33,50],[34,54]],
  [[38,59],[39,65]],
  [[44,69],[45,74],[48,73]],
  [[55,73],[57,70]],
  [[62,67],[64,61],[67,60]],
  [[70,56],[72,51],[75,51],[74,45]],
  // Follow the bends in the ski run.
  [[78,39],[81,37],[85,38],[88,43],[87,48]],
  [[84,57],[86,60],[88,63],[89,66]],
  [[94,68],[95,63],[90,58],[89,53],[91,50]],
  [[95,42],[94,39],[91,35]],
  [[87,27],[82,27],[79,30]],
  // Climb back across the ice pillars to the summit.
  [[71,28],[69,23],[68,18]],
  [[62,20],[60,24]],
  [[54,30],[52,27]],
  [[47,33],[46,33]],
  [[41,29],[43,24],[44,19],[48,19],[49,15]]
]);

// Rows start with a level marker. Extra points carry the path around the
// scenery on its way to the next marker. Coordinates are panorama percentages.
function route(rows:[number,number,...Bend[]][]) {
  return trail(rows.map(([x,y])=>({x,y})),rows.slice(0,-1).map(([,,...bends])=>bends));
}

const zones:Record<number,{art:string;trail:typeof mountainTrail}>={
  1:{art:new URL('./assets/emberdeep/fortress.png',import.meta.url).href,trail:route([
    // West gallery, molten chasm, aqueduct and the sealed arch.
    [6,41,[9,38]],[14,45],[22,51,[25,52]],[26,63,[22,69]],[16,71],
    [8,76,[7,82],[16,82]],[24,78],[33,73,[37,68]],[44,64],[53,64],
    [62,64],[71,64,[76,66]],[82,73],[92,70,[97,63]],[91,52],
    [82,46],[73,45,[69,43]],[67,33],[59,36,[56,41]],[51,43]
  ])},
  [FIRST_MOUNTAIN_CHAPTER]:{art:new URL('./assets/emberdeep/mountain-map.webp',import.meta.url).href,trail:mountainTrail},
  25:{art:new URL('./assets/emberdeep/swamp.png',import.meta.url).href,trail:route([
    // Cross the lily beds, round the waterfall and climb the temple steps.
    [7,53,[9,62]],[15,64],[24,57,[30,57]],[32,65,[30,69]],[21,73],
    [12,80,[13,84],[22,83]],[32,81],[43,75,[47,72]],[54,79],[67,76],
    [80,78,[87,80]],[92,71,[96,63]],[89,55],[80,60],[70,62],
    [59,62],[49,61,[50,56]],[53,48],[58,36],[64,25,[67,22]],[75,25],[70,40]
  ])},
  26:{art:new URL('./assets/emberdeep/forest.png',import.meta.url).href,trail:route([
    // Climb the hollow oak and take the two rope bridges over the creek.
    [7,72],[16,66,[19,59]],[13,53,[9,47],[10,34]],[17,28],[26,32],
    [35,34],[44,32],[53,28],[62,29],[71,30],[81,34],[92,29,[96,38]],
    [90,48],[81,55,[75,59]],[66,51],[57,46,[50,44]],[46,53],
    [36,56,[29,54]],[25,65],[34,70],[45,73],[55,69]
  ])},
  27:{art:new URL('./assets/emberdeep/desert.png',import.meta.url).href,trail:route([
    // From the caravan into the dunes, across the oasis and up to the tomb.
    [88,54],[81,62],[72,65],[65,59],[56,64],[47,58],
    [38,62],[29,60,[23,60]],[18,69,[20,73]],[29,76],[40,73],[51,77],
    [62,74],[73,79],[85,75,[96,70]],[96,56,[96,43]],[87,40],
    [77,48],[68,44,[64,46]],[57,49],[49,43],[40,49],[30,45],
    [22,52],[11,56,[6,55],[8,46]],[16,38]
  ])},
  28:{art:new URL('./assets/emberdeep/island.png',import.meta.url).href,trail:route([
    // Follow the ridge to the falls, then sail back through the arch to the fleet.
    [25,57],[32,47],[38,34],[47,28],[56,32,[60,29]],[64,22],
    [73,20,[77,23]],[80,34],[89,40,[96,46]],[92,58],[82,56],
    [72,58],[61,58,[57,52]],[51,46],[42,51,[37,56]],[42,65],
    [52,74,[44,79]],[33,75],[21,66],[10,57]
  ])},
  [ENTRY.id]:{art:new URL('./assets/emberdeep/castle.png',import.meta.url).href,trail:route([
    // Winding galleries on either side of the great hall, then the throne stairs.
    [6,70],[15,74],[24,69,[27,65]],[19,58],[10,52,[6,49]],
    [9,37],[17,31],[26,38,[29,42]],[31,52],[39,61],[48,65],
    [57,70],[67,73],[77,70],[86,66],[94,58,[97,50]],
    [91,41],[83,35,[78,36]],[76,46],[78,58],[67,54]
  ])}
};

export function zoneMap(region:number) {
  return zones[regions[region].first];
}

export function trailStates(region:number|undefined,save:StorySave|null,previewTarget?:number) {
  const ids=region!==undefined ? regions[region].chapters : regions.map(r=>r.first);
  const current=save?.chapter ?? 0;
  const active=region!==undefined ? ids.indexOf(current) : regionIndex(current);
  return ids.slice(1).map((id,i)=>{
    if(previewTarget!==undefined) return i+1===previewTarget ? 'active' : 'gold';
    if(i+1===active) return 'active';
    const visited=region!==undefined ? save?.mapTimes[id]!==undefined :
      regions[i+1].chapters.some(c=>save?.mapTimes[c]!==undefined);
    if(visited) return 'gold';
    return 'mist';
  });
}
