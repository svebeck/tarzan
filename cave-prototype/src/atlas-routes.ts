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
// scenery on its way to the next marker. Trace in the 836 × 470 atlas canvas
// coordinates so the same points line up on portrait and landscape screens.
function route(rows:[number,number,...Bend[]][]) {
  const stops=rows.map(([x,y])=>({x:x*100/836,y:y*100/470}));
  const curves=rows.slice(0,-1).map(([,,...bends])=>bends.map(([x,y]):Bend=>[x*100/836,y*100/470]));
  return trail(stops,curves);
}

const zones:Record<number,{art:string;trail:typeof mountainTrail}>={
  1:{art:new URL('./assets/emberdeep/caves-map.webp',import.meta.url).href,trail:route([
    // Descend to the sluice, cross the viaduct and ascend to the webbed lock.
    [216,110],[141,106],[75,111,[125,143]],
    [84,157,[67,164]],[146,171,[198,184],[155,202]],
    [86,209,[85,231],[22,245]],[93,259],[183,245],[276,224,[317,225],[295,253]],
    [331,257],[402,246],[489,233],[566,221],[645,205,[669,203]],
    [715,180,[681,167]],[596,155],[541,163],[448,168,[419,164],[488,151]],
    [502,140,[507,135],[466,126]],[470,105]
  ])},
  [FIRST_MOUNTAIN_CHAPTER]:{art:new URL('./assets/emberdeep/mountain-map.webp',import.meta.url).href,trail:mountainTrail},
  25:{art:new URL('./assets/emberdeep/jungle-map.webp',import.meta.url).href,trail:route([
    // Stilt village, mangrove arch, lotus stepping stones and the serpent gate.
    [78,150,[130,152]],[145,176,[64,193],[148,227]],[66,251,[91,279]],
    [130,303],[219,320],[297,330],[368,366,[383,390],[447,399],[487,380]],
    [499,365],[566,343],[644,351],[720,344,[747,320],[805,317]],
    [778,282,[671,265]],[695,258,[729,250],[702,222]],[633,220],[719,216,[736,192]],
    [787,188,[756,176],[819,160]],[785,128],[707,111],[639,126],[571,125],
    [507,123],[444,105]
  ])},
  26:{art:new URL('./assets/emberdeep/forest-map.webp',import.meta.url).href,trail:route([
    // The oak stairs lead into the canopy, then two rope bridges lead to the mill and den.
    [350,311,[278,321],[328,349]],[272,355],[167,357],[83,366,[47,364],[73,315],[160,290]],
    [203,260,[207,252],[138,239]],[112,205,[170,188]],[212,151,[225,149],[155,143]],
    [172,96],[240,111],[301,92,[359,114]],[385,114],[451,121],[517,126,[590,133]],
    [613,94],[687,114],[756,97,[778,134],[730,135]],
    [705,174,[647,174]],[578,198,[559,217],[599,244]],
    [628,285,[548,282]],[570,315,[542,310]],[509,287],[421,281]
  ])},
  27:{art:new URL('./assets/emberdeep/desert-map.webp',import.meta.url).href,trail:route([
    // From the caravan past the fallen head, across the oasis bridge and up the Sphinx.
    [106,399],[192,382],[268,378],[332,364,[314,336]],
    [264,326,[183,292],[276,264]],[182,239],[267,230],[331,231],[375,285],[417,354],[475,337],[531,337],
    [586,346],[644,354,[713,330]],[656,309],[697,264,[573,243]],
    [632,217,[588,201],[685,178]],[608,157,[707,134]],[690,126,[652,109],[732,83]],
    [666,89,[617,92]],[565,120],[500,107],[433,101,[402,106]],
    [373,125],[315,144],[260,122]
  ])},
  28:{art:new URL('./assets/emberdeep/island-map.webp',import.meta.url).href,trail:route([
    // Follow the ridge to the lighthouse, cross the broken quays and board the Black Gale.
    [349,86],[416,88],[481,82,[521,82]],[539,106],[595,109,[615,109],[628,87]],[673,80,[634,94],[622,113],[638,127]],
    [670,133,[687,137],[631,151]],[702,164],[770,162,[707,184]],[769,208,[706,222]],
    [696,247],[630,245],[571,253],[515,257],[452,258,[405,278]],
    [391,283],[323,302,[308,299],[309,273],[270,266]],
    [253,248,[265,229]],[331,213],[256,184]
  ])},
  [ENTRY.id]:{art:new URL('./assets/emberdeep/castle-map.webp',import.meta.url).href,trail:route([
    // Drawbridge, forge, fountain court, library, chapel, bell tower and throne.
    [140,359,[176,383]],[230,374],[322,351,[376,354],[428,341],[429,306]],
    [397,277],[322,267],[244,264,[166,265],[231,242],[138,224]],
    [175,197],[238,195,[282,196]],[312,212],[378,215],[458,221],[534,226],[601,223],
    [665,218],[730,205,[784,199],[741,179]],[738,158,[767,141]],[772,110,[776,82]],
    [693,83],[619,83,[595,124]],[552,124],[486,124]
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
