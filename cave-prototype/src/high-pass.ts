import {Material as M,ridge} from './generator.ts';

export const summitFire={x:606,y:130};
export const summit={x:630,y:136,landing:{x:615,y:126}};
export const iceHeart={x:598,y:140};

type Box=(x:number,y:number,w:number,h:number,m:number)=>void;
type Shaft=(x:number,bottom:number,top:number)=>void;

// The two deep lifts turn a corner just under the trail. Walking off a
// ladder drops onto a landing instead of all the way to the cave galleries.
export function liftHead(x:number,top:number){
  return x===530 ? 108 : x===600 ? 122 : top;
}

export function carveHighPass(surface:Uint8Array,box:Box,shaft:Shaft,
  fillWater:(left:number,right:number,bed:number,top:number)=>void,landingSpace:boolean){
  function ladder(x:number,base:number,top:number){
    box(x-1,base,2,top-base+1,M.Air);
    shaft(x-1,base,top);
  }
  function landing(x:number,upper:number,top:number){
    const y=liftHead(x,top);
    box(x,y,2,top-y,M.Stone);
    box(x,top-2,2,2,M.Snow);
    box(upper-1,y-1,x-upper+1,1,M.Stone);
    box(upper-1,y,x-upper+3,3,M.Air);
    // A low lintel stops a running miner. Roll under or mine it out to
    // enter the deep shaft deliberately.
    box(upper+1,y+1,x-upper-(landingSpace ? 2 : 1),2,M.Ice);
    ladder(upper,y,top);
  }
  landing(530,landingSpace ? 527 : 528,113);

  // The flume and its collectible stay connected below the lake at y=99.
  ridge([[538,113],[543,118],[548,118],[549,126],[551,126],[552,129],[557,131],
    [560,131],[564,118],[566,117],[567,116],[569,112],[582,112],[586,116],[592,122],
    [596,126],[599,126],[603,130],[609,130],[613,126],[620,126],[621,137],
    [623,137],[624,136],[634,136],[638,139]],(x,y)=>{
    const ice=x>=558 && x<=566 || x>=587 && x<592 || x>=621 && x<624;
    surface[x]=y;
    box(x,110,1,y-110,M.Stone);
    box(x,y,1,140-y,M.Air);
    box(x,y-2,1,2,ice ? M.Ice : M.Snow);
  });
  // An old ore tunnel passes beneath the lookout. A spin jump from
  // the lower shoulder or a hook into the beam also reaches the crest.
  box(549,118,15,5,M.Air);
  box(549,117,15,1,M.Ice);
  box(554,118,2,5,M.Tungsten);
  box(553,122,4,1,M.Tungsten);
  ladder(548,118,126);
  box(547,130,5,1,M.Wood);
  // Snow islands mark the way out if a glide falls short.
  fillWater(566,586,112,116);
  // Taper the ends into the lake so a chilled swimmer can clamber out.
  // Leave water channels either side of the gnome's snowbank.
  for(const [left,tops] of [
    [569,[115,116,117,116]],
    [574,[115,116,117,118,118,117,116]],
    [582,[116,117,116]]
  ] as const){
    tops.forEach((top,i)=>{
      const x=left+i;
      box(x,112,1,top-112,M.Ice);
      if(top===118)box(x,top-1,1,1,M.Snow);
      surface[x]=top;
    });
  }
  // Reopen the deep ladder where the new ridge crosses its upper rungs.
  box(600,110,2,liftHead(600,126)-110,M.Air);
  landing(600,597,126);
  // Protect the Yeti's footing and leave the throwing arc over the
  // two fighting shelves clear. A ladder climbs out of the landing bowl.
  box(628,133,6,3,M.Bedrock);
  box(613,123,5,1,M.Bedrock);
  ladder(620,126,137);
  // A refuelling stop on the westbound flight to the heart.
  box(610,142,7,1,M.Ice);
  box(611,141,5,1,M.Stone);
  box(613,140,2,1,M.Stone);
  box(593,139,8,1,M.Ice);
  box(594,138,5,1,M.Stone);
  box(595,137,2,1,M.Stone);
}
