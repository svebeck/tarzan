import type { StorySave } from './story.ts';

// Three-star targets in seconds, keyed by stable save ID. Budget extra time
// for boss cycles, moving platforms and water settling in puzzle rooms.
export const targets:Readonly<Record<number,number>>={
  // Cottage and caves
  0:14,1:14,2:24,5:18,6:22,12:25,7:28,8:22,13:27,3:28,9:24,10:31,
  11:24,14:32,15:28,16:36,100:30,101:35,102:33,103:36,17:75,
  // Mountains
  18:25,19:24,20:27,21:35,22:30,23:32,24:28,120:25,121:35,122:27,123:36,
  124:23,125:30,126:32,127:36,128:24,129:31,130:32,131:36,39:75,
  // Jungle
  25:27,33:30,34:36,35:34,140:20,141:24,142:35,143:25,144:25,145:26,
  146:31,147:30,148:29,157:30,149:28,150:34,151:36,152:29,156:30,153:33,154:39,155:80,
  // Forest
  26:32,30:27,31:29,32:29,40:34,41:25,42:32,43:27,160:24,161:23,162:28,
  163:28,164:35,165:26,172:26,166:27,173:30,167:30,168:35,169:30,170:34,171:80,
  // Desert
  27:28,180:25,181:31,240:28,182:32,183:30,184:31,241:24,185:33,186:28,187:27,
  242:25,189:30,190:34,243:35,191:35,192:32,244:28,193:37,194:35,195:32,245:36,
  196:38,197:40,246:38,198:85,
  // Island
  28:27,200:23,201:24,202:34,203:31,204:30,205:30,206:27,207:35,208:32,
  209:28,210:35,211:28,212:30,213:29,214:30,215:38,216:33,217:39,218:85,
  // Castle
  36:30,37:34,38:42,220:32,221:31,222:40,223:35,224:33,225:37,236:36,226:34,
  227:36,228:38,229:30,230:36,231:40,232:37,233:39,234:36,235:43,29:125,
  // Hidden routes
  1001:26,1002:13,1003:18,1004:15,1005:22
};

export const awards={pickup:100,kill:200,boss:1000};
export type LevelRecord={ms:number;score:number};
export function starTimes(id:number){
  const three=targets[id];
  return {three:three*1000,two:Math.ceil(three*1.75)*1000};
}

export function rateLevel(id:number,ms:number,bonus=0){
  const {two,three}=starTimes(id);
  // Use the same precision as the visible stopwatch.
  const shown=Math.floor(ms/100)*100;
  const stars=shown<=three ? 3 : shown<=two ? 2 : 1;
  return {ms,stars,score:stars*1000+bonus};
}

export function levelBest(save:StorySave|null,id:number){
  const ms=save?.mapTimes[id] ?? save?.sideTimes?.[id];
  if(ms===undefined)return;
  // Saves made before scoring still earn their time stars.
  const record=save?.records?.[id];
  const fastest=rateLevel(id,Math.min(ms,record?.ms ?? ms));
  return {...fastest,score:Math.max(fastest.score,record?.score ?? 0)};
}

// The fastest time and highest score may come from different attempts.
// Neither replaces a split on the player's original route.
export function recordClear(save:StorySave,id:number,result:LevelRecord){
  const best=levelBest(save,id);
  return {...save.records,[id]:{
    ms:Math.min(result.ms,best?.ms ?? Infinity),
    score:Math.max(result.score,best?.score ?? 0)
  }};
}
