import {badgePreviewIds} from "./badges.ts";
import {definitions} from './engine.ts';
import {challengeCardsMarkup,createChallengeAlerts} from './ui.ts';
import './preview.css';

/** Uses the production result renderer, without invoking evaluators or persistence. */
export function mountChallengePreview(shell:HTMLElement) {
  const choices=definitions.filter(d=>d.live || d.status === "Approved");
  let index=0;
  const alerts=createChallengeAlerts();
  shell.innerHTML=`<h1 id="menu-title">Challenge Preview</h1>
    <p class="challenge-preview-note">Trigger the real Burn Burst alert: 0.9-second entrance, four-second hold, 0.3-second exit. Preview only — no progress is saved.</p>
    <div class="challenge-preview-controls">
      <label>Challenge<select aria-label="Preview challenge"></select></label>
      <nav aria-label="Preview controls">
        <button type="button" data-preview="previous">Previous challenge</button>
        <button type="button" data-preview="next">Next challenge</button>
        <button type="button" data-preview="single">Trigger unlock</button>
        <button type="button" data-preview="multiple">Trigger three unlocks</button>
        <button type="button" data-preview="error">Preview save error</button>
        <button type="button" data-preview="clear">Clear preview</button>
      </nav>
    </div>
    <div class="challenge-preview-stage" aria-label="Badge card previews">
      <div class="achievement-list"><div class="achievement-grid challenge-badge-preview-grid">${challengeCardsMarkup(choices.filter(d=>badgePreviewIds.includes(d.id)).sort((a,b)=>badgePreviewIds.indexOf(a.id)-badgePreviewIds.indexOf(b.id)))}</div></div>
      <p data-preview-empty>Choose a challenge and trigger its notification.</p>
    </div>`;
  for(const card of shell.querySelectorAll<HTMLElement>('[data-challenge-id]')) {
    const button=document.createElement('button');
    button.type='button';button.dataset.previewBadge=card.dataset.challengeId;
    button.textContent='Preview unlock';
    card.querySelector(".challenge-card-content")!.append(button);
  }
  const select=shell.querySelector<HTMLSelectElement>('select')!;
  choices.forEach((d,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=d.name;select.append(option);});
  const empty=shell.querySelector<HTMLElement>('[data-preview-empty]')!;
  function trigger(mode:string) {
    const focus=document.activeElement instanceof HTMLElement ? document.activeElement : null;
    alerts.clear();empty.hidden=mode!=='clear';
    if(mode==='clear')return;
    const ids=mode==='error'?[]:Array.from({length:mode==='multiple'?3:1},(_,offset)=>choices[(index+offset)%choices.length].id);
    alerts.show(ids,mode==='error'?'Preview save failure':undefined);
    if(focus && shell.contains(focus))focus.focus({preventScroll:true});
  }
  select.onchange=()=>{index=Number(select.value);};
  function click(event:MouseEvent) {
    const badge=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-preview-badge]')?.dataset.previewBadge;
    if(badge){index=choices.findIndex(d=>d.id===badge);select.value=String(index);trigger('single');return;}
    const action=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-preview]')?.dataset.preview;
    if(!action)return;
    if(action==='previous'||action==='next') {
      index=(index+(action==='next'?1:-1)+choices.length)%choices.length;
      select.value=String(index);
    } else trigger(action);
  }
  shell.addEventListener('click',click);
  trigger('single');
  return ()=>{alerts.clear();shell.removeEventListener('click',click);};
}
