import type {TravelPose} from './travel-art.ts';

// Signed sleeve indices mirror across the shoulder. The near hand is the
// free hand, the far one holds the tool. Coordinates are native art pixels.
const down=0,low=1,diagonal=2,sweep=3,carry=4,out=5,high=6,reach=7,
  raised=8,up=9,guard=10,punch=11,tuck=12;

// Switch to the articulated aiming pose above the horizontal dead zone.
// The overlap keeps a thumbstick near its edge from alternating rigs.
export function tiltedAim(pitch:number,previous=false) {
  return Math.abs(pitch)>=(previous ? 16 : 22)*Math.PI/180;
}

const directions=[down,low,diagonal,sweep,out,high,reach,raised,up];
export function pointingArm(angle:number,extended=false) {
  const step=Math.round(Math.asin(Math.sin(angle))*8/Math.PI);
  const frame=extended && step===0 ? punch : directions[step+4];
  return Math.cos(angle)<0 && frame!==up && frame!==down ? -frame : frame;
}

type Boot=readonly [x:number,y:number,pitch:number];
function pose(near:number,far:number,torsoX=0,headX=0,headY=0,dip=0,
  feet?:readonly [Boot,Boot]) {
  return {near,far,torsoX,headX,headY,dip,lanternX:-Math.sign(torsoX),feet};
}

// The back boot sweeps up first. On descent the front foot reaches for
// the floor and the hands open out before the knees take the landing.
const jump={
  rise:pose(-sweep,reach,1,1,1,0,[[6,-11,.28],[-6,-15,-.66]]),
  apex:pose(-out,high,1,1,0,0,[[7,-12,.27],[-5,-12,-.66]]),
  fall:pose(-reach,raised,0,0,-1,0,[[4,-16,-.28],[-5,-14,-.3]]),
  jet:pose(-diagonal,guard,1,1,0,0,[[2,-16,-.32],[-5,-14,-.68]]),
  hang:pose(-raised,reach,0,0,0,0,[[6,-14,.30],[2,-11,.16]]),
  glide:pose(-reach,reach,0,0,0,0,[[-2,-14,-.16],[-8,-11,-.52]]),
  vine:pose(reach,raised,0,0,0,0,[[4,-16,-.32],[-4,-13,-.65]]),
  swim:pose(-sweep,guard,1,1,0),
};
const grounded={
  stand:pose(-low,diagonal),
  crouch:pose(tuck,carry,3,2,-2),
  slide:pose(-out,carry,-2,-1,-1,1),
  land:pose(-diagonal,sweep,1,1,-1,2),
  recover:pose(-low,carry,1,0,0,1),
  reel:pose(guard,out,-1,0,1),
  brace:pose(tuck,out,1,1,-1,1),
  windup:pose(guard,raised,-2,-1,1),
  strike:pose(-diagonal,out,2,1,-1,1),
  follow:pose(-sweep,diagonal,1,1,-1,1),
  hurt:pose(high,guard,-2,-1,1,1),
  stun:pose(-low,low,-1,1,-2,2),
  down:pose(-diagonal,tuck,0,0,-1),
  lift:pose(out,out,-1,0,1),
  throw:pose(-sweep,out,1,1,0),
  spin:pose(tuck,tuck,2,2,-4),
  wave:pose(raised,low),
};
const poses={...jump,...grounded};
export type Action=keyof typeof poses;
export type ActionPose=TravelPose & {dip:number;feet?:readonly [Boot,Boot]};

export function airAction(vy:number):Action {
  return vy>2 ? 'rise' : vy< -2 ? 'fall' : 'apex';
}

// Stroke progression follows the simulation, including a delayed recovery
// on the trailing arm. The two hands never reverse together.
const pull=[high,out,sweep,diagonal,low,-low,-diagonal,-sweep,-diagonal,down,tuck,guard,high];
function swimmingArm(phase:number) {
  return pull[Math.round(Math.max(0,Math.min(1,phase))*(pull.length-1))];
}

export function actionPose(action:Action,hasTool:boolean,stroke:number|null=null):ActionPose {
  const base=poses[action];
  if(action==='swim' && stroke!==null) {
    return {...base,far:swimmingArm(stroke*1.14),near:swimmingArm((stroke-.13)*1.15)};
  }
  if(hasTool && (action==='rise'||action==='apex'||action==='fall'||action==='jet'||action==='land'||
     action==='recover'||action==='crouch'||action==='slide'||action==='stand'||action==='hurt'||action==='stun')) {
    return {...base,far:carry};
  }
  return base;
}
