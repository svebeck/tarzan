import {Material as M} from './generator.ts';
import {depth} from './world-depth.ts';
import RAPIER from '@dimforge/rapier2d-compat';
import {KeyDoor} from './key-door.ts';
import type {Game} from './game.ts';

export const bootVault={gate:40.5,bed:depth+86,plate:43,boots:{x:46,y:89.8}};
export const deck=depth+95;
export const boardingHatches=[{x:4,width:4},{x:30,width:2}];
export function inCove(p:RAPIER.Vector){
  return p.x>=29 && p.x<48 && p.y>=bootVault.bed-1 && p.y<deck ||
    p.x>=12 && p.x<40 && p.y>=depth+80 && p.y<depth+91;
}

export class Cove {
  readonly grate:KeyDoor;
  private readonly hatches:RAPIER.Collider[];
  sealed=false;
  trapped=false;
  constructor(game:Game){
    this.grate=new KeyDoor(game.physics,bootVault.gate,bootVault.bed,3);
    this.grate.restoreOpen();
    this.hatches=boardingHatches.map(({x,width})=>game.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(width/2,.16).setTranslation(x,deck-.16).setFriction(0).setEnabled(false)));
  }
  takeBoots(p:RAPIER.Vector){
    if(Math.hypot(p.x-bootVault.boots.x,p.y-bootVault.boots.y-depth)<1)this.trapped=true;
  }
  step(game:Game,p:RAPIER.Vector,dt:number){
    const release=this.trapped && game.weighted && game.grounded &&
      Math.abs(p.x-bootVault.plate)<1.2 && Math.abs(p.y-game.footOffset-bootVault.bed)<.25;
    if(release)this.trapped=false;
    const lift=this.grate.lift;
    if(this.trapped && lift>0)this.grate.setLift(Math.max(0,lift-4*dt));
    if(!this.trapped && lift<1)this.grate.setLift(Math.min(1,lift+3*dt));
    return release;
  }
  seal(closed:boolean){
    this.sealed=closed;
    for(const hatch of this.hatches)hatch.setEnabled(closed);
  }
  reset(){
    this.trapped=false;
    this.grate.restoreOpen();
    this.seal(false);
  }
}

// Drop in from camp. The east branch holds the boots. Follow the
// lower passage west and climb back east to board the ship.
function boardingCove(
  box:(x:number,y:number,w:number,h:number,m:number)=>void,
  fillWater:(left:number,right:number,bed:number,top:number,amount?:number)=>void,
  version:number){
  box(26,80,22,13,M.Bedrock);
  box(48,85,1,1,M.Stone);
  box(48,86,1,8,M.Air);
  fillWater(48,49,86,93);
  fillWater(26,48,80,95,0);
  box(29,86,10,9,M.Air);
  box(39,86,6,3,M.Air);
  box(42,89,5,4,M.Air);
  box(39,93,8,2,M.Bedrock);
  box(39,94,6,1,M.Sand);
  box(45,94,2,1,M.Air);
  box(44,86,1,1,M.Bedrock);
  fillWater(39,45,86,89);
  if(version>=41){
    // A flooded passage runs west below the return crossing. The lip
    // at either end keeps the trapped air above the pools separate.
    box(11,80,28,11,M.Bedrock);
    fillWater(11,39,80,91,0);
    box(31,91,6,4,M.Bedrock);
    box(37,85,2,6,M.Air);
    box(39,85,1,1,M.Air);
    box(34,81,1,8,M.Air);
    box(35,83,2,6,M.Air);
    box(17,81,17,3,M.Air);
    box(15,83,3,3,M.Air);
    box(13,85,20,6,M.Air);
    // Two exposed stone ribs. Drop into the pool between them to
    // get below the hanging rock and push off the bottom again.
    for(const x of [19,25])box(x,85,2,3,M.Bedrock);
    for(const x of [22,28])box(x,88,1,3,M.Bedrock);
    fillWater(13,34,81,86);
    fillWater(34,37,81,89);
    fillWater(37,39,85,93);
    fillWater(39,40,85,89);
    if(version>=42){
      // Scour the lower channel into two hollows. Keep the sill at
      // each end and the continuous rock shelf between the two routes.
      for(const [x,w] of [[20,6],[29,3]]){
        box(x,80,w,1,M.Air);
        fillWater(x,x+w,80,81);
      }
      box(21,83,3,1,M.Bedrock);
      box(30,83,1,1,M.Bedrock);
      // The upper walls taper away from the boot takeoffs. Keep the
      // crests at 88 and a full jump arc on the approach to each one.
      box(12,87,1,2,M.Air);
      box(13,89,2,2,M.Bedrock);
      box(15,90,3,1,M.Bedrock);
      box(20,90,5,1,M.Bedrock);
      box(21,89,2,1,M.Bedrock);
      box(27,90,2,1,M.Bedrock);
      box(27,85,1,2,M.Bedrock);
      box(31,89,2,2,M.Bedrock);
      box(32,87,1,2,M.Bedrock);
      box(41,88,1,1,M.Bedrock);
      box(42,92,1,1,M.Bedrock);
      box(46,92,1,1,M.Bedrock);
    }
    return;
  }
  if(version===40){
    // A rock lip traps air beneath the causeway. The weight of the boots
    // keeps the player on the two waist-deep landings between jumps.
    box(31,94,6,1,M.Bedrock);
    box(36,91,1,3,M.Bedrock);
    // The extra depth prevents a single running jump up both steps.
    box(37,85,3,1,M.Air);
    fillWater(37,40,85,86);
    box(35,86,2,2,M.Bedrock);
    box(33,86,2,4,M.Bedrock);
    box(31,86,2,2,M.Bedrock);
    box(29,86,2,4,M.Bedrock);
    fillWater(29,36,86,91);
    fillWater(36,39,86,93);
    return;
  }
  // v39 ramp, for terrain migration.
  // Follow the slope with the underside of the arch, leaving a continuous
  // three-tile passage up to the submerged launch shelf.
  for(let x=29;x<=35;x++){
    const rise=Math.min(6,36-x);
    if(x>=31 && x<35)box(x,89+rise,1,6-rise,M.Bedrock);
    box(x,86,1,rise,M.Bedrock);
  }
  fillWater(29,39,86,93);
}

export function coastalPass(surface:Uint8Array,
  box:(x:number,y:number,w:number,h:number,m:number)=>void,
  fillWater:(left:number,right:number,bed:number,top:number,amount?:number)=>void,
  version:number){
  // Keep the takeoff flat. A roll jump can clear a long gap, but only
  // a spin jump clears the face of the coastal shelf from this side.
  for(let x=103;x<130;x++){
    const y=x<114 ? Math.min(99,94+Math.floor((x-103)*.7)) : Math.max(96,100-Math.floor((129-x)/2));
    surface[x]=y;
    box(x,y,1,104-y,M.Air);
    box(x,y-2,1,2,x<110 ? M.Sand : M.Dirt);
  }
  box(101,94,4,1,M.Sand);
  surface.fill(95,101,105);
  // A root arch interrupts the downhill run. Come up the west rungs
  // onto a dry takeoff. There is room to spin but no long roll launch.
  box(110,92,13,4,M.Bedrock);
  box(122,96,1,1,M.Air);
  surface[122]=96;
  box(110,96,4,3,M.Bedrock);
  box(116,93,6,2,M.Air);
  for(let x=118;x<130;x++){
    const bottom=surface[x]+3;
    const top=102+Math.min(4,Math.floor((x-118)*.55));
    box(x,bottom,1,top-bottom,M.Bedrock);
  }
  box(118,95,2,4,M.Bedrock);
  box(116,95,2,3,M.Air);
  box(120,95,2,3,M.Air);
  box(105,92,6,1,M.Bedrock);
  // A return-only shortcut to the gallery. The sea floor and the ribs
  // above and below the bolt prevent digging around it from the east.
  box(2,79,105,1,M.Bedrock);
  box(96,80,11,13,M.Bedrock);
  box(80,80,22,4,M.Air);
  box(82,80,20,1,M.Bedrock);
  box(100,79,2,2,M.Air);
  box(80,80,2,18,M.Air);
  box(82,90,5,1,M.Stone);
  box(82,91,5,3,M.Air);
  box(83,91,1,3,M.Clay);

  if(version>=39)boardingCove(box,fillWater,version);
  else oldCove(box,fillWater);
  // A sea arch above the ship closes the aerial approach, including
  // late returns with Boost or a jet pack. The high gate clears the cable.
  for(let x=2;x<35;x++){
    const curve=Math.sqrt(1-((x-18)/17)**2);
    const roof=x>=31 ? 103 : Math.round(103+8*curve+Math.sin(x*.84));
    box(x,roof,1,Math.round(108+6*curve)-roof,M.Bedrock);
  }
}

// Retained for the three-way merge of terrain in pre-fork saves.
function oldCove(box:(x:number,y:number,w:number,h:number,m:number)=>void,
  fillWater:(left:number,right:number,bed:number,top:number)=>void){
  box(29,80,17,4,M.Bedrock);
  box(29,84,17,11,M.Air);
  box(39,84,1,11,M.Bedrock);
  box(40,84,6,2,M.Bedrock);
  box(40,90,5,4,M.Bedrock);
  box(40,94,4,1,M.Sand);
  box(44,93,1,1,M.Sand);
  box(45,86,4,8,M.Air);
  box(45,85,4,1,M.Stone);
  box(45,91,1,2,M.Bedrock);
  box(38,92,1,1,M.Bedrock);
  fillWater(40,49,86,93);
  // Air on both sides. The ship ladder stops clear of the current.
  box(27,84,2,9,M.Air);
  box(27,83,2,1,M.Bedrock);
  fillWater(27,39,84,93);
  box(31,87,4,8,M.Bedrock);
}
