import {Material as M} from './generator.ts';
import type {AuthoredLevel} from './game.ts';
import {terrainBox} from './deep-transit.ts';
import type {JungleFeatures} from './jungle.ts';

// The first two vines hang from the fig behind the islet. Its branches stay in the
// background, so the player can swing past the trunk in either direction.
export const mangrove:JungleFeatures={
  id:-1,slug:'mangrove',hints:[],
  vines:[{x:395.5,y:110,length:12,ceiling:true},{x:408.5,y:111,length:14,ceiling:true},
    {x:472.5,y:113,length:8,ceiling:true}],
  walls:[],thorns:[],patrols:[
    {kind:'dartFrog',x:402.5,y:99,left:400.7,right:404.3},
    {kind:'piranha',x:397,y:93,left:395,right:399},
    {kind:'crocodile',x:408,y:94.5,left:405,right:412}
  ]
};
export const riverCoil={x:447,y:95};
export const coffin={x:439.5,y:183};
export const shrineGate={x:456.5,bottom:191,top:196,width:.84};

export function carveShrine(level:AuthoredLevel){
  const box=terrainBox(level);
  // A branch off the second ladder. Roll beneath the stone lintel,
  // then jump the two broken steps to reach the burial niche.
  const shaft=level.ladders!.find(l=>l.x===427 && l.top>=187)!;
  // A landing stops a descent at the crypt. Continue down on the west.
  level.ladders=[...level.ladders!,{x:424,bottom:175,top:180,landing:true},
    {x:427,bottom:shaft.bottom,top:175,landing:true}];
  shaft.bottom=180;
  box(423,175,3,8);
  box(422,174,4,1,M.Stone);
  box(425,179,1,1,M.Stone);
  box(426,179,2,1,M.Bedrock);
  box(428,179,15,8,M.Bedrock);
  box(428,180,4,1);
  box(428,181,2,2);
  level.rollPassages!.push({x:430,y:180,width:2});
  box(432,180,10,6);
  box(434,180,2,2,M.Foundation);
  box(436,180,2,1,M.Foundation);
  box(438,180,4,3,M.Foundation);
  box(438,186,3,1);
  // Mossy buttress over the eastern doorway. Key it into the shrine
  // floor and carry it above the neighbouring canopy.
  for(let y=196;y<224;y++){
    const left=y<199?451:y<206?453:y<216?452:454;
    box(left,y,457-left,1,y===196 || y===205 || y===216 ? M.Foundation : M.Bedrock);
  }
  box(453,174,4,17,M.Bedrock);
  box(436,189,19,1,M.Bedrock);
  level.machines!.push({id:'sarcophagus',control:'lever',stations:[coffin],target:coffin,width:1,travel:0});
}

export const gliderRoost={x:476,y:123};

export function growMangrove(surface:Uint8Array,
  box:(x:number,y:number,w:number,h:number,m:number)=>void,
  shaft:(x:number,bottom:number,top:number)=>void,
  fillWater:(left:number,right:number,bed:number,top:number,amount?:number)=>void,canopy=false){
  // One dry landing between swings. Rungs on the west face and the
  // far shore let swimmers rejoin after either miss.
  for(let x=400;x<=404;x++){
    surface[x]=99;
    box(x,90,1,8,M.Dirt);
    box(x,98,1,1,M.Grass);
  }
  box(399,91,1,1,M.Dirt);
  shaft(398,92,99);
  box(413,92,1,1,M.Dirt);
  shaft(413,93,canopy ? 102 : 95);
  if(canopy){
    // Climb out of the river after the second swing, double back through
    // the crown of the fig and jump across the old shrine's broken crest.
    box(415,93,3,18,M.Bedrock);
    fillWater(415,418,93,97,0);
    box(415,109,3,2,M.Foundation);
    box(412,101,1,1,M.Wood);
    box(409,103,3,1,M.Wood);
    box(403,105,4,1,M.Wood);
    box(408,108,4,1,M.Wood);
    // Recess the portal under the overhang, with its approach clear.
    box(418,97,1,7,M.Bedrock);
    box(419,102,1,2,M.Bedrock);
    box(418,104,2,1,M.Foundation);
    shaft(418,105,111);
    shaft(420,97,105);
  }
  box(426,93,2,4,M.Dirt);
  box(426,96,2,1,M.Grass);
  box(426,91,6,3,M.Air);
  box(428,90,4,1,M.Stone);
  box(430,91,2,7,M.Air);
  shaft(430,91,97);
  // A low shrine rising out of the swamp. Keep the whole lunge on
  // solid footing, including when the Coil breaches beside either bank.
  for(let x=437;x<457;x++){
    surface[x]=95;
    box(x,88,1,6,M.Stone);
    box(x,94,1,1,M.Foundation);
  }
  // Fresh spring under the roots. Keep a wide swim lane and a sloping
  // floor that also works for a miner walking in gravity boots.
  for(let x=457;x<485;x++){
    const rise=Math.max(0,Math.abs(x-470)-6);
    const floor=82+Math.floor(rise/2)+(x>=467 && x<=469 ? 1 : 0);
    const mouth=x<462 || x>=479;
    const roof=mouth ? 101 : 87+Math.floor(rise/2)+(x>=466 && x<=472 ? 2 : 0);
    box(x,81,1,floor-81,M.Stone);
    box(x,floor,1,roof-floor,M.Air);
    if(!mouth){
      const top=97+Math.min(5,x-462,478-x)-(x===466 || x===477 ? 1 : 0);
      box(x,roof,1,top-roof-1,M.Dirt);
      box(x,top-1,1,1,M.Grass);
      surface[x]=top;
    }else surface[x]=94;
    fillWater(x,x+1,floor,94);
  }
  shaft(457,85,95);
  // Swing west from the wet ladder onto a higher bough. The hook can
  // also catch these platforms from above the spring.
  box(476,105,4,1,M.Wood);
  box(466,106,4,1,M.Wood);
  shaft(480,84,106);
  box(468,113,12,1,M.Wood);
  shaft(466,107,114);
  box(473,122,5,1,M.Wood);
  shaft(478,114,123);
}
