import type {Game} from './game.ts';
import {coreValue,projects,type Project} from './mine-lodge.ts';

export function showContracts(panel:HTMLElement,game:Game,save:()=>void){
  const board=game.goldshaft!.lodge;
  function refresh(message=''){
    const slip=document.createElement('div');
    slip.className='mine-lodge';
    slip.innerHTML=`
      <div class="order-slip">
        <h3>Contract ${board.orders+1} <b>+${board.pay} G</b></h3>
        <div>At ${board.target} m or deeper</div>
        <p>Collect ${board.quota} minerals<br><em>or</em> ${board.objective.toLowerCase()}.</p>
        <div class="order-track" aria-hidden="true"></div>
        <small>${board.ready ? 'Complete · Collect your pay' : board.active ?
          board.progress+' / '+board.quota+' minerals · Progress survives rescue' : 'Return here for payment.'}</small>
      </div>`;
    const track=slip.querySelector('.order-track')!;
    for(let i=0;i<board.quota;i++){
      const block=document.createElement('i');
      if(i<board.progress)block.className='filled';
      track.append(block);
    }
    const action=document.createElement('button');
    action.className='contract-action';
    if(board.ready || !board.active){
      const ready=board.ready,pay=board.pay;
      action.textContent=ready?'Collect '+pay+' G':'Accept contract';
      action.onclick=()=>{
        if(!(ready?board.claim(game):board.accept(game)))return;
        save();
        refresh(ready?'Paid '+pay+' G · New contract posted':'Accepted · Return here when finished');
      };
    }else{
      action.setAttribute('aria-pressed',String(board.tracked));
      action.textContent=board.tracked?'Mute progress updates':'Show progress updates';
      action.onclick=()=>{board.tracked=!board.tracked;save();refresh();};
    }
    const feedback=document.createElement('output');
    feedback.setAttribute('aria-live','polite');
    feedback.textContent=message;
    slip.append(action,feedback);
    panel.replaceChildren(slip);
    action.focus();
  }
  refresh();
}

// The records book opens at the cottage door. Draw a timber alcove behind the current hero.
export function showRecords(panel:HTMLElement,game:Game,hero:HTMLCanvasElement){
  const mine=game.goldshaft!,board=mine.lodge,best=board.records(mine);
  const book=document.createElement('div');
  book.className='mine-lodge';
  book.innerHTML=`
    <canvas class="record-room" width="216" height="56" aria-hidden="true"></canvas>
    <table class="lodge-records">
      <thead><tr><th></th><th>This mine</th><th>Best</th></tr></thead>
      <tbody>
        <tr><th>Depth</th><td>${mine.best} m</td><td>${best.depth} m</td></tr>
        <tr><th>Contracts</th><td>${board.orders}</td><td>${best.orders}</td></tr>
        <tr><th>Guardian chests</th><td>${mine.chestsOpened}</td><td>${best.chests}</td></tr>
      </tbody>
    </table>`;
  const ctx=book.querySelector('canvas')!.getContext('2d')!;
  const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  rect(0,0,216,56,'#281420');
  for(let y=0;y<52;y+=7){
    rect(0,y,216,6,y%2?'#603030':'#512734');rect(0,y,216,1,'#753836');
  }
  for(const x of [3,65,144,205]){
    rect(x,0,8,50,'#2f1826');rect(x+1,0,4,50,'#86412c');rect(x+1,0,1,50,'#cd6932');
  }
  for(const x of [22,161]){
    rect(x,6,32,31,'#261427');rect(x+2,8,28,27,'#f59632');
    rect(x+2,17,28,18,'#ffcb65');rect(x+2,27,28,8,'#fff0ab');
    rect(x+15,7,2,28,'#542431');rect(x+2,20,28,2,'#542431');
    rect(x-2,37,36,3,'#371728');rect(x-2,37,36,1,'#c6753b');
  }
  rect(0,49,216,1,'#e88d49');rect(0,50,216,3,'#894533');
  ctx.drawImage(hero,76,2);
  // Open ledger on a writing desk.
  rect(112,35,28,4,'#291622');rect(112,35,28,1,'#e79544');
  for(const x of [114,133])rect(x,39,4,10,'#371827');
  rect(116,30,20,5,'#be773a');
  for(const x of [117,126]){
    rect(x,28,8,6,'#ffe5a2');rect(x+1,30,5,1,'#985733');rect(x+1,32,4,1,'#985733');
  }
  panel.replaceChildren(book);
}

export function showWorkshop(panel:HTMLElement,game:Game,save:()=>void){
  const mine=game.goldshaft!,board=mine.lodge;
  const lodge=document.createElement('div');
  lodge.className='mine-lodge';
  lodge.innerHTML=`
    <h3>Core upgrades <b></b></h3>
    <div class="lodge-projects"></div>
    <output aria-live="polite"></output>`;
  const wallet=lodge.querySelector('.mine-lodge > h3 b')!;
  const rows=lodge.querySelector('.lodge-projects')!;
  const feedback=lodge.querySelector('output')!;
  function refresh(message?:string){
    wallet.textContent=mine.gold+' G · '+mine.spareCores+' spare '+(mine.spareCores===1?'core':'cores');
    feedback.textContent=message ?? 'Your first six guardian cores are reserved for armour.';
    rows.replaceChildren();
    function action(id:Project|'sell',title:string,effect:string,cost:string,locked:boolean){
      const button=document.createElement('button');
      button.disabled=!mine.spareCores || locked;
      const name=document.createElement('b'),benefit=document.createElement('span'),price=document.createElement('strong');
      name.textContent=title;benefit.textContent=effect;price.textContent=cost;
      button.append(name,benefit,price);
      button.onclick=()=>{
        if(!board.buy(id,game))return;
        save();
        refresh(id==='sell' ? 'Core sold · +'+coreValue+' G' : title+' installed for this mine.');
        panel.querySelector<HTMLButtonElement>('button:enabled')?.focus();
      };
      rows.append(button);
    }
    for(const {id,name,effect} of projects){
      const next=board.next(id);
      const locked=next && mine.best<next.depth;
      const cost=!next?'Max':locked?'Reach '+next.depth+' m':next.price+' G · 1 core';
      action(id,name+' · '+board.ranks[id]+'/5',effect+' per rank',cost,!next || !!locked || mine.gold<next.price);
    }
    action('sell','Sell a spare core','Trade one guardian core for gold','+'+coreValue+' G',false);
  }
  refresh();
  panel.replaceChildren(lodge);
}
