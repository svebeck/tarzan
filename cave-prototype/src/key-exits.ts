import {HEIGHT,Material,WIDTH} from './generator.ts';
import type {StoryChapter} from './story.ts';

// Keep doors clear of the last ladder, cable landing or split route.
// The remaining exits use an alcove opening onto the final approach.
const doorColumns:Partial<Record<number,number>>={
  35:14, // Thorncoil Temple returns from the east.
  40:94, // The last cable ends here.
  41:93, // Leave space to step off the ladder.
  42:93,
  147:56,
  153:20, // The lower bank returns west below the starting runway.
  243:90, // Keep both well ladders outside the door.
  244:90,
};

export function buildKeyExit(chapter:StoryChapter,id:number) {
  const {level,portal}=chapter;
  if(!portal)return;
  const {solid,water,lava,swamp}=level.layout;
  const floor=Math.round(portal.y-.88);
  const east=id!==35 && id!==153;
  const column=Math.floor(portal.x);
  const door=doorColumns[id] ?? column-4;
  const wall=east ? Math.min(WIDTH-1,column+3) : column-4;
  const left=Math.min(door,wall),right=Math.max(door,wall);
  // Embed the moving gate in fixed terrain. The exit can be reached by
  // walking through the gate, including on maps where flight and digging
  // make the outside of its shelter accessible.
  // Raise the vault over the crest, keeping the lintel against the door.
  for(let x=left;x<=right;x++) {
    const offset=Math.abs(x-column);
    const roof=floor+(offset<=2 ? 5 : 4);
    for(let y=floor-1;y<=Math.min(roof,HEIGHT-1);y++) {
      const i=x+y*WIDTH;
      solid[i]=x===wall || y===floor-1 || y===roof || (offset===2 && y===floor+4) ? Material.Bedrock : Material.Air;
      water[i]=lava[i]=0;
      if(swamp)swamp[i]=0;
    }
  }
  level.keyDoor={x:door+.5,y:floor};
}
