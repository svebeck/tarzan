import RAPIER from '@dimforge/rapier2d-compat';

const halfWidth=.42;

export class KeyDoor {
  readonly x:number;
  readonly y:number;
  private readonly height:number;
  unlocked=false;
  onClear?:()=>void;
  lift=0;
  needsKey=false;
  private readonly barrier:RAPIER.Collider;

  constructor(world:RAPIER.World,x:number,y:number,height=4) {
    this.height=height;
    this.x=x;
    this.y=y;
    this.barrier=world.createCollider(RAPIER.ColliderDesc.cuboid(halfWidth,height/2)
      .setTranslation(x,y+height/2).setFriction(0));
  }

  restoreOpen() {
    this.unlocked=true;
    this.needsKey=false;
    this.setLift(1);
  }

  restoreClosed() {
    this.unlocked=this.needsKey=false;
    this.setLift(0);
  }

  // Keep the permanent bolt state separate from temporary encounter locks.
  setLift(lift:number) {
    this.lift=lift;
    this.barrier.setEnabled(lift<1);
    if(lift<1){
      this.barrier.setHalfExtents({x:halfWidth,y:this.height*(1-lift)/2});
      this.barrier.setTranslation({x:this.x,y:this.y+this.height*(1+lift)/2});
    }
  }

  step(world:RAPIER.World,player:RAPIER.Vector,foot:number,hasKey:boolean,dt:number) {
    const height=this.height;
    let opening=false;
    if(!this.unlocked) {
      const dx=this.x-player.x;
      const withinReach=Math.abs(dx)<1.65 && foot>=this.y-.32 && foot<=this.y+height-1.6;
      const gap=Math.abs(dx)-halfWidth-.02;
      // Check the approach before the gate itself, on the player's floor.
      const blocked=withinReach && gap>0 &&
        world.castRay(new RAPIER.Ray(player,{x:Math.sign(dx),y:0}),gap,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
      const nearby=withinReach && !blocked;
      this.needsKey=nearby && !hasKey;
      opening=nearby && hasKey;
      this.unlocked=opening;
    }
    if(this.unlocked && this.lift<1) {
      this.setLift(Math.min(1,this.lift+dt*2.7));
      if(this.lift===1)this.onClear?.();
    }
    return opening;
  }
}
