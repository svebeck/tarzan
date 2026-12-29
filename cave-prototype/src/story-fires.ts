import type {Game} from './game.ts';

export type Fire={id:string;x:number;y:number;overhead?:boolean;vent?:{x:number;y:number}};
export type FireSave=Pick<Game['checkpointProgress'],'hasKey'|'keyUsed'|'opened'|'doors'> & {id:string;wizardDown?:boolean};

// The coordinates are the hearth's feet. IDs survive terrain tweaks.
export const storyFires:Partial<Record<number,Fire[]>>={
  17:[{id:'lock',x:68.5,y:43}],
  39:[{id:'summit',x:64,y:35}],
  35:[{id:'aqueduct',x:92,y:50}],
  155:[{id:'coil',x:35.5,y:26}],
  171:[{id:'clearing',x:41,y:26,overhead:true}],
  194:[{id:'court',x:43,y:21,vent:{x:47.15,y:14}}],
  198:[{id:'tomb',x:36,y:26,overhead:true}],
  218:[{id:'deck',x:55,y:29}],
  29:[{id:'keep',x:71,y:27,overhead:true},{id:'throne',x:81,y:41,overhead:true}]
};

export function readFire(chapter:number,value:FireSave|undefined){
  if(!value || !storyFires[chapter]?.some(f=>f.id===value.id))return;
  const {id,hasKey,keyUsed,opened,doors}=value;
  if([hasKey,keyUsed,opened].some(b=>typeof b!=='boolean'))return;
  if(chapter===29 && (!Array.isArray(doors)||doors.length!==2||
    !doors.every(d=>d?.taken===true && d.opened===true) || id==='throne' && !opened))return;
  if(chapter===35 && !hasKey)return;
  return {id,hasKey,keyUsed,opened,doors,wizardDown:chapter===29 && (value.wizardDown===true||id==='throne')};
}
