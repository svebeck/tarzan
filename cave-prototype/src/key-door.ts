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
    this.lift=1;
    this.needsKey=false;
    this.barrier.setEnabled(false);
  }

  restoreClosed() {
    this.unlocked=this.needsKey=false;
    this.lift=0;
    this.barrier.setHalfExtents({x:halfWidth,y:this.height/2});
    this.barrier.setTranslation({x:this.x,y:this.y+this.height/2});
    this.barrier.setEnabled(true);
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
      this.lift=Math.min(1,this.lift+dt*2.7);
      if(this.lift===1) {
        this.barrier.setEnabled(false);
        this.onClear?.();
      }
      else {
        this.barrier.setHalfExtents({x:halfWidth,y:height*(1-this.lift)/2});
        this.barrier.setTranslation({x:this.x,y:this.y+height*(1+this.lift)/2});
      }
    }
    return opening;
  }
}
