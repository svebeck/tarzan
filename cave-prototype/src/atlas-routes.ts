import {mountainStops, regions, regionIndex} from './atlas.ts';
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
  return {points,distances,at};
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

const mountainIds=regions[regionIndex(FIRST_MOUNTAIN_CHAPTER)].chapters;
export function trailStates(snow:boolean,save:StorySave|null,previewTarget?:number) {
  const ids=snow ? mountainIds : regions.map(r=>r.first);
  const current=save?.chapter ?? 0;
  const active=snow ? ids.indexOf(current) : regionIndex(current);
  return ids.slice(1).map((id,i)=>{
    if(previewTarget!==undefined) return i+1===previewTarget ? 'active' : 'gold';
    if(i+1===active) return 'active';
    const visited=snow ? save?.mapTimes[id]!==undefined :
      regions[i+1].chapters.some(c=>save?.mapTimes[c]!==undefined);
    if(visited) return 'gold';
    return 'mist';
  });
}
