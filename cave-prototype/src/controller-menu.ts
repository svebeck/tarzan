import { Pad } from './controller.ts';

// Use the same buttons, radios and checkboxes as mouse and keyboard navigation.
// Rebuild rows only on navigation, since changing mode or filtering can hide controls.
export function controllerMenu(menu:HTMLDialogElement) {
  const help=menu.querySelector<HTMLDetailsElement>('#controls-help')!;
  const graphics=menu.querySelector<HTMLDetailsElement>('#graphics-settings')!;
  const world=menu.querySelector<HTMLSelectElement>('#map-picker select')!;
  const visible=(selector:string)=>Array.from(menu.querySelectorAll<HTMLElement>(selector))
    .filter(el=>el.getClientRects().length && !el.matches(':disabled'));
  function rows() {
    const rows:HTMLElement[][]=[];
    function group(selector:string) {
      let top=-Infinity;
      for(const el of visible(selector)) {
        const y=el.getBoundingClientRect().top;
        if(Math.abs(y-top)>5) {
          rows.push([]);
          top=y;
        }
        rows.at(-1)!.push(el);
      }
    }
    group('[data-mode]');
    group('#character-picker input');
    group('.menu-actions button');
    group('#pad-actions button');
    group('#map-picker select');
    group('#map-list button');
    group('#debug-link');
    group('#emberdeep-scenes a');
    group('#emberdeep-link');
    group('#controls-help summary');
    group('.game-options input');
    group('#graphics-settings summary');
    if(graphics.open) group('#graphics-settings input');
    return rows;
  }
  function focus(element:HTMLElement) {
    element.focus({preventScroll:true});
    const box=element.closest('label') ?? element;
    box.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function initial() {
    const [target]=visible('#play-game').concat(visible('#map-list [aria-current]'),visible('#map-list button'));
    if(target) focus(target);
  }
  function filter(step:number) {
    world.selectedIndex=(world.selectedIndex+step+world.length)%world.length;
    world.dispatchEvent(new Event('change'));
  }
  function navigate(direction:number) {
    const active=document.activeElement as HTMLElement;
    const groups=rows();
    const row=groups.findIndex(group=>group.includes(active));
    if(row<0) return initial();
    const choices=groups[row],col=choices.indexOf(active);
    const step=direction===Pad.up || direction===Pad.left ? -1 : 1;
    if(direction===Pad.left || direction===Pad.right) {
      if(active===world) filter(step);
      else focus(choices[(col+choices.length+step)%choices.length]);
    } else {
      const next=groups[(row+step+groups.length)%groups.length];
      focus(next.find(el=>el.matches(':checked,[aria-pressed="true"]') && !el.matches('[type=checkbox]')) ??
        next[Math.min(col,next.length-1)]);
    }
  }
  function confirm() {
    const active=document.activeElement;
    if(active===world) return filter(1);
    if(!(active instanceof HTMLElement) || !menu.contains(active) || active===menu) return initial();
    active.click();
    if(active===help.querySelector('summary') && help.open) help.scrollIntoView({block:'nearest'});
  }
  function closeHelp() {
    const panel=graphics.open && (graphics.contains(document.activeElement) || !help.open) ? graphics : help;
    if(!panel.open) return false;
    panel.open=false;
    focus(panel.querySelector('summary')!);
    return true;
  }
  return {initial,navigate,confirm,closeHelp};
}
