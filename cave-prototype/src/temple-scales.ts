import RAPIER from '@dimforge/rapier2d-compat';
import type {Game} from './game.ts';

export const scales={x:32.5,width:3,top:26,liftX:43,boarding:26,travel:17,bed:19,axle:47};
const thickness=.7;

export class TempleScales {
  private readonly pan:RAPIER.RigidBody;
  private readonly tray:RAPIER.Collider;
  private speed=0;
  readonly ladder={x:scales.liftX,bottom:scales.bed,top:scales.boarding};

  constructor(game:Game){
    this.pan=game.physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(scales.x,scales.top-thickness/2));
    this.tray=game.physics.createCollider(RAPIER.ColliderDesc.cuboid(scales.width/2-.02,thickness/2)
      .setFriction(.9),this.pan);
    game.ladders.push(this.ladder,{x:scales.x+scales.width/2-.69,bottom:scales.top-scales.travel,top:scales.top});
  }

  update(game:Game,lift:{y:number; base:number}){
    const {crates}=game;
    const {x,top,width,travel}=scales;
    // The actual pan drives both the opposite deck and the ladder it draws
    // out of the pool. One tile of payout always takes up one tile of chain.
    const surface=this.pan.translation().y+thickness/2;
    const drop=Math.max(0,Math.min(travel,top-surface));
    this.ladder.top=lift.y=lift.base+drop;
    let loaded=false;
    for(const egg of crates.active.values()){
      if(egg===crates.carried)continue;
      const p=egg.body.translation();
      if(Math.abs(p.x-x)<width/2){
        // A passing, carried or bouncing egg must not engage the hoist.
        if(Math.abs(egg.body.linvel().y+this.speed)<.5){
          game.physics.contactPair(this.tray,egg.collider,manifold=>{
            if(manifold.numSolverContacts()>0)loaded=true;
          });
        }
      }else if(p.y<24)crates.smash(egg);
    }
    if(!crates.active.size && Math.abs(game.player.translation().x-16)>1.5)crates.spawn({x:16,y:26.45});

    // Start gently to give the miner time to board. If the weight is removed,
    // the heavier empty lift draws the pan back up. Brake at either stop.
    const dt=game.physics.timestep;
    const remaining=(loaded?travel:0)-drop;
    const limit=Math.min(4.5,Math.abs(remaining)/dt,Math.sqrt(12*Math.abs(remaining)));
    this.speed=Math.max(-limit,Math.min(limit,this.speed+Math.sign(remaining)*(drop<1.6 && loaded ? .19 : 5)*dt));
    const next=Math.abs(remaining)<.001 ? drop+remaining : Math.max(0,Math.min(travel,drop+this.speed*dt));
    this.pan.setNextKinematicTranslation({x,y:top-thickness/2-next});
    return loaded;
  }
}
