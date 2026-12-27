import { MATERIAL_HARDNESS, Material, type Cave } from './cave.ts';
import { CHUNK_SIZE } from './contour.ts';

type Point = {x:number;y:number};
type Corner = {point:Point; outside:Point; edges:TerrainEdge[]};
type TerrainEdge = {a:Corner; b:Corner; normal:Point; materialA:number; materialB:number};
type Contact = {point:Point; edge:TerrainEdge; fraction:number; material:number};
type Flight = {point:Point; direction:Point; remaining:number};
type GrappleImpact = {point:Point; direction:Point} & (
  {kind:'attach'|'bounce'; material:number} | {kind:'enemy'; material?:never}
);
type HitEnemy = (origin:Point,direction:Point,maxDistance:number)=>number|undefined;


const SHOT_SPEED=38;
const BOUNCE_SPEED=12;
const BOUNCE_DISTANCE=1.35;
const MAX_GRIP_HARDNESS=MATERIAL_HARDNESS[Material.Stone];
const REEL_SPEED=5.5;
const ATTACH_REEL_DISTANCE=2;
const ATTACH_REEL_SPEED=8;
const CLEARANCE=.035;
const MIN_LENGTH=.85;
export const MAX_ROPE_BENDS=16;

const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const cross=(ax:number,ay:number,bx:number,by:number)=>ax*by-ay*bx;
const cornerKey=({x,y}:Point)=>`${x},${y}`;

export class Grapple {
  range=15;
  private readonly cave:Cave;
  private readonly hitEnemy?:HitEnemy;
  private flight:Flight|null=null;
  private rebound:Flight|null=null;
  private anchor:{point:Point; contact:Point; normal:Point}|null=null;
  private bends:Corner[]=[];
  private length=0;
  private remainingPull=0;
  private usedLength=0;
  private previousEnd:Point|null=null;
  private revision=-1;
  private chunks=new Map<number,TerrainEdge[]>();
  get deployed() { return !!(this.flight || this.rebound || this.anchor); }
  get attached() { return !!this.anchor; }
  get direction() { return this.flight?.direction ?? this.rebound?.direction ?? this.anchor?.normal; }
  get points() {
    const tip=this.flight ?? this.rebound;
    return this.anchor ? [this.anchor.point,...this.bends.map(bend=>bend.outside)] : tip ? [tip.point] : [];
  }

  constructor(cave:Cave,hitEnemy?:HitEnemy) { this.cave=cave;this.hitEnemy=hitEnemy; }

  toggle(origin:Point,direction:Point) {
    if(this.deployed) { this.release();return; }
    const length=Math.hypot(direction.x,direction.y);
    if(length>.001) this.flight={point:origin,direction:{x:direction.x/length,y:direction.y/length},remaining:this.range};
  }

  release() {
    this.flight=this.rebound=this.anchor=this.previousEnd=null;
    this.bends.length=0;
    this.remainingPull=0;
  }

  // The mine slides its physics window as the miner descends or reels up.
  // Rebind bends to the shifted contour on the next syncTerrain call.
  shift(dy:number){
    if(!this.deployed)return;
    for(const point of [this.anchor?.point,this.anchor?.contact,this.flight?.point,this.rebound?.point,this.previousEnd]){
      if(point)point.y+=dy;
    }
    // Corners reference shared chunk vertices. Leave the terrain untouched.
    const shifted=({x,y}:Point)=>({x,y:y+dy});
    this.bends=this.bends.map(b=>({...b,point:shifted(b.point),outside:shifted(b.outside)}));
    this.revision=-1;
  }

  private syncTerrain() {
    if(this.revision===this.cave.revision) return;
    const corners=new Map<string,Corner>();
    const getCorner=(point:Point)=>{
      const key=cornerKey(point);
      let corner=corners.get(key);
      if(!corner) {
        corner={point,outside:point,edges:[]};
        corners.set(key,corner);
      }
      return corner;
    };
    this.chunks.clear();
    for(const [id,chunk] of this.cave.chunks) {
      const edges=chunk.edges.map(([a,b])=>{
        const span=distance(a,b);
        // Contour edges are clockwise, so the left normal points into air.
        const edge={a:getCorner(a),b:getCorner(b),normal:{x:(a.y-b.y)/span,y:(b.x-a.x)/span},
          materialA:a.material,materialB:b.material};
        edge.a.edges.push(edge);edge.b.edges.push(edge);
        return edge;
      });
      this.chunks.set(id,edges);
    }
    for(const corner of corners.values()) {
      let x=0,y=0;
      for(const {normal} of corner.edges) { x+=normal.x;y+=normal.y; }
      const first=corner.edges[0].normal;
      const offset=CLEARANCE/Math.max(.5,x*first.x+y*first.y);
      corner.outside={x:corner.point.x+x*offset,y:corner.point.y+y*offset};
    }
    this.revision=this.cave.revision;
    if(!this.anchor) return;
    const {point,contact,normal}=this.anchor;
    const hit=this.trace(point,{x:contact.x-normal.x*CLEARANCE,y:contact.y-normal.y*CLEARANCE});
    if(!hit || MATERIAL_HARDNESS[hit.material]>MAX_GRIP_HARDNESS) {
      this.release();
      return;
    }
    const rebuilt:Corner[]=[];
    for(const bend of this.bends) {
      const corner=corners.get(cornerKey(bend.point));
      if(!corner) break;
      rebuilt.push(corner);
    }
    this.bends=rebuilt;
  }

  private trace(from:Point,to:Point) {
    const dx=to.x-from.x,dy=to.y-from.y;
    const x0=Math.max(0,Math.floor((Math.min(from.x,to.x)-1)/CHUNK_SIZE));
    const x1=Math.min(this.cave.columns-1,Math.floor(Math.max(from.x,to.x)/CHUNK_SIZE));
    const y0=Math.max(0,Math.floor((Math.min(from.y,to.y)-1)/CHUNK_SIZE));
    const y1=Math.floor(Math.max(from.y,to.y)/CHUNK_SIZE);
    let hit:Contact|null=null;
    for(let cy=y0;cy<=y1;cy++) for(let cx=x0;cx<=x1;cx++) {
      const edges=this.chunks.get(cx+cy*this.cave.columns);
      if(!edges) continue;
      for(const edge of edges) {
        const a=edge.a.point,b=edge.b.point,ex=b.x-a.x,ey=b.y-a.y;
        const det=cross(dx,dy,ex,ey);
        if(Math.abs(det)<1e-8) continue;
        const ax=a.x-from.x,ay=a.y-from.y;
        const fraction=cross(ax,ay,ex,ey)/det;
        const alongEdge=cross(ax,ay,dx,dy)/det;
        if(fraction<0 || fraction>(hit?.fraction ?? 1) || alongEdge<0 || alongEdge>1) continue;
        hit={point:{x:from.x+fraction*dx,y:from.y+fraction*dy},edge,fraction,
          material:alongEdge<=.5 ? edge.materialA : edge.materialB};
      }
    }
    return hit;
  }

  private detour(from:Point,to:Point,edge:TerrainEdge,first:Corner) {
    const route:Corner[]=[];
    let end=from,corner=first,previous:Corner|null=null;
    let cost=0,walked=0;
    // Walk the obstructing surface and keep just the vertices that the rope
    // actually needs. Try both ends of the hit edge in follow().
    while(walked<this.range && route.length+this.bends.length<MAX_ROPE_BENDS) {
      if(this.trace(end,corner.outside)) {
        if(!previous || this.trace(previous.outside,corner.outside)) return null;
        route.push(previous);
        if(route.length+this.bends.length>=MAX_ROPE_BENDS) return null;
        cost+=distance(end,previous.outside);
        end=previous.outside;
      }
      if(!this.trace(corner.outside,to)) {
        route.push(corner);
        const length=cost+distance(end,corner.outside)+distance(corner.outside,to);
        return {route,length};
      }
      const next=corner.edges.find(candidate=>candidate!==edge);
      if(!next) return null;
      previous=corner;
      corner=next.a===corner ? next.b : next.a;
      if(corner===first) return null;
      walked+=distance(previous.point,corner.point);
      edge=next;
    }
    return null;
  }

  private follow(player:Point) {
    if(!this.anchor) return;
    while(this.bends.length && !this.trace(this.bends.at(-2)?.outside ?? this.anchor.point,player))
      this.bends.pop();

    const end=this.bends.at(-1)?.outside ?? this.anchor.point;
    const hit=this.trace(end,player);
    if(hit) {
      const left=this.detour(end,player,hit.edge,hit.edge.a);
      const right=this.detour(end,player,hit.edge,hit.edge.b);
      // Prefer bends near the previous rope line so it follows the side the
      // miner moved around, even if the other side becomes slightly shorter.
      const score=(option:NonNullable<typeof left>)=>{
        if(!this.previousEnd) return option.length;
        const tip=option.route[0].outside, old=this.previousEnd;
        const extra=distance(end,tip)+distance(tip,old)-distance(end,old);
        return option.length+extra*3;
      };
      const best=left && right ? (score(left)<=score(right) ? left : right) : left ?? right;
      if(!best) { this.release();return; }
      this.bends.push(...best.route);
    }
    this.previousEnd=player;
    this.usedLength=0;
    let last=this.anchor.point;
    for(const bend of this.bends) {
      this.usedLength+=distance(last,bend.outside);
      last=bend.outside;
    }
  }

  private adjustLength(reel:number,dt:number) {
    if(reel<0) this.remainingPull=0;
    const pull=Math.min(this.remainingPull,ATTACH_REEL_SPEED*dt);
    this.remainingPull-=pull;
    const change=pull>0 ? Math.max(pull,reel*REEL_SPEED*dt) : reel*REEL_SPEED*dt;
    this.length=Math.max(MIN_LENGTH,Math.min(this.range,this.length-change));
  }

  private stepRebound(rebound:Flight,player:Point,dt:number) {
    const {point}=rebound;
    if(rebound.remaining>0) {
      const travel=Math.min(rebound.remaining,BOUNCE_SPEED*dt);
      const end={x:point.x+rebound.direction.x*travel,y:point.y+rebound.direction.y*travel};
      if(this.trace(point,end)) rebound.remaining=0;
      else {
        rebound.point=end;
        rebound.remaining-=travel;
      }
      return;
    }
    const span=distance(point,player),travel=SHOT_SPEED*dt;
    if(span<=travel) { this.release();return; }
    const direction={x:(player.x-point.x)/span,y:(player.y-point.y)/span};
    const end={x:point.x+direction.x*travel,y:point.y+direction.y*travel};
    if(this.trace(point,end)) { this.release();return; }
    rebound.direction=direction;
    rebound.point=end;
  }

  step(player:Point,reel:number,dt:number):GrappleImpact|null {
    if(!this.deployed) return null;
    this.syncTerrain();
    if(this.rebound) {
      this.stepRebound(this.rebound,player,dt);
      return null;
    }
    const shot=this.flight;
    if(shot) {
      const travel=Math.min(shot.remaining,SHOT_SPEED*dt);
      const end={x:shot.point.x+shot.direction.x*travel,y:shot.point.y+shot.direction.y*travel};
      const hit=this.trace(shot.point,end);
      // Only the outgoing tip can strike, up to the first solid surface.
      const enemyDistance=this.hitEnemy?.(shot.point,shot.direction,travel*(hit?.fraction ?? 1));
      if(enemyDistance!==undefined) {
        const point={x:shot.point.x+shot.direction.x*enemyDistance,y:shot.point.y+shot.direction.y*enemyDistance};
        this.flight=null;
        this.rebound={point,direction:shot.direction,remaining:0};
        return {point,direction:shot.direction,kind:'enemy'};
      }
      if(!hit) {
        shot.point=end;
        shot.remaining-=travel;
        if(shot.remaining<=0) this.release();
        return null;
      }
      const contact=hit.point,normal=hit.edge.normal;
      const point={x:contact.x+normal.x*CLEARANCE,y:contact.y+normal.y*CLEARANCE};
      this.flight=null;
      if(MATERIAL_HARDNESS[hit.material]>MAX_GRIP_HARDNESS) {
        const dot=shot.direction.x*normal.x+shot.direction.y*normal.y;
        this.rebound={point,direction:{x:shot.direction.x-2*dot*normal.x,y:shot.direction.y-2*dot*normal.y},
          remaining:Math.min(BOUNCE_DISTANCE,distance(point,player)*.75)};
        return {point:contact,direction:shot.direction,kind:'bounce',material:hit.material};
      }
      this.anchor={point,contact,normal};
      this.follow(player);
      if(this.anchor) {
        const span=distance(this.bends.at(-1)?.outside ?? point,player);
        this.length=this.usedLength+Math.max(MIN_LENGTH,span);
        this.remainingPull=Math.min(ATTACH_REEL_DISTANCE,Math.max(0,span-MIN_LENGTH));
        this.adjustLength(0,dt);
      }
      return {point:contact,direction:shot.direction,kind:'attach',material:hit.material};
    }
    this.follow(player);
    if(this.anchor) this.adjustLength(reel,dt);
    return null;
  }

  constrain(player:Point,velocity:Point,dt:number) {
    if(!this.anchor) return velocity;
    const end=this.bends.at(-1)?.outside ?? this.anchor.point;
    const dx=player.x-end.x,dy=player.y-end.y,span=Math.hypot(dx,dy);
    if(span<.001) return velocity;
    const nx=dx/span,ny=dy/span;
    const available=Math.max(MIN_LENGTH,this.length-this.usedLength);
    const maxOutward=Math.max(-11,(available-span)/dt);
    const excess=velocity.x*nx+velocity.y*ny-maxOutward;
    return excess>0 ? {x:velocity.x-nx*excess,y:velocity.y-ny*excess} : velocity;
  }
}
