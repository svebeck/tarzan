import type {Game} from './game.ts';
import type {Excavations,MineSave} from './goldshaft.ts';

// Separate from Story and Expedition. One record per edited band, with
// the run header committed in the same transaction as the new tunnels.
export async function mineStorage(){
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('basalt-goldshaft',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('mine');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('Mine storage blocked'));
  });
  const cuts:Excavations=new Map();
  const chart=new Map<number,Uint8Array>();
  let save:MineSave|undefined;
  await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('mine');
    const req=tx.objectStore('mine').openCursor();
    req.onsuccess=()=>{
      const cursor=req.result;
      if(!cursor)return;
      if(cursor.key==='run')save=cursor.value;
      else if(typeof cursor.key==='number')cuts.set(cursor.key,new Set<number>(cursor.value));
      else if(typeof cursor.key==='string' && cursor.key.startsWith('chart:'))chart.set(Number(cursor.key.slice(6)),cursor.value);
      cursor.continue();
    };
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error);
  });
  return {save,cuts,chart,write(game:Game,replace=false){
    return new Promise<void>((resolve,reject)=>{
      const mine=game.goldshaft!;
      const tx=db.transaction('mine','readwrite'),store=tx.objectStore('mine');
      if(replace)store.clear();
      store.put(mine.save(game),'run');
      for(const band of mine.dirty)store.put(Uint16Array.from(mine.cuts.get(band)!),band);
      mine.dirty.clear();
      for(const band of mine.chartDirty)store.put(mine.chart.get(band)!,'chart:'+band);
      mine.chartDirty.clear();
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error);
    });
  }};
}
