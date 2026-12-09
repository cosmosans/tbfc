import type { TrainingRecap, TrainingRecapPlayer } from './trainingRecap.ts';
import { trainingNotches } from './captainTrainingView.ts';
import { animateNotches } from './notchAnimation';
import { animateVibeReward, vibeRewardMarkup } from './vibeReward';
import { createVibeReactionPlayer } from './vibeReactions';
import { mountVibeFanfare } from './vibeFanfare';
import { lineupPreviewSprite } from './lineupPreviewSprite';
import { readRenderPreferences } from './renderModes';
import { audio } from './matchAudio';
import { hint } from './screenUI';
const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const headshots = import.meta.glob<string>('./art/headshots/*.png', { eager: true, query: '?url', import: 'default' });
const compactMessage = (text: string) => text.replace(/(Passing|Pace|Tackling|Finishing|Dribbling|Stamina): (\d+(?:\.\d+)?) development notches/g, '$1 +$2');
function sessionPreviews(p: TrainingRecapPlayer) {
  const slug = p.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const headshot = headshots[`./art/headshots/${slug}.png`];
  // Old reports lack explicit associations; keep their text together rather than guess.
  const sessions = p.sessionDetails ?? [{ id: 'legacy', result: p.sessions.join(' · '), outcomes: p.outcomes, message: p.messages.join(' ') }];
  return sessions.map(s => `<div class="training-session-preview"><div class="training-session-author">${headshot ? `<img class="cr-face cr-headshot" src="${esc(headshot)}" alt="">` : ''}<strong>${esc(p.name)}</strong></div><p class="training-session-result">${esc(s.result)}</p>${s.outcomes.map(o => `<p class="training-session-outcome">${esc(o)}</p>`).join('')}${s.message ? `<blockquote>${esc(compactMessage(s.message))}</blockquote>` : ''}</div>`).join('');
}
export function showTrainingRecap(report: TrainingRecap, shell: HTMLElement, sprite: (name: string) => string, done: () => void) {
  if (!report.players.length || shell.querySelector('dialog[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'cc-recognition-dialog cc-training-recap';
  dialog.setAttribute('aria-labelledby', 'training-recap-title');
  const prefs = readRenderPreferences();
  const reduced = prefs.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  dialog.classList.toggle('is-reduced-motion', reduced);
  dialog.classList.toggle('is-reduced-flashing', prefs.reducedFlashing);
  let index = 0, generation = 0, complete = false, dispose = () => {};
  const viewed = new Set<number>(report.dismissed ? report.players.map((_, i) => i) : []);
  function render(final = false) {
    dispose();
    dialog.getAnimations({ subtree: true }).forEach(a => a.cancel());
    const run = ++generation, p = report.players[index];
    final ||= viewed.has(index) || reduced;
    viewed.add(index);
    complete = final;
    dialog.classList.toggle("is-complete-slide", final);
    dialog.innerHTML = `<article><header><h1 id="training-recap-title">TRAINING RECAP</h1><p>CANDLER PARK · WEEKLY PRACTICE</p><b>${index + 1} OF ${report.players.length}</b></header><div class="training-recap-columns"><section class="cc-award-stage"><div class="cc-award-character"><span class="cc-award-sprite" role="img" aria-label="${esc(p.name)}"></span></div><div class="cc-award-info"><h2>${esc(p.name)}</h2><p>${esc([...new Set(p.sessions)].join(' · '))}</p></div>${vibeRewardMarkup(final ? p.after : p.before, p.after, false)}<p class="training-vibe-total">${p.vibeEarned > 0 ? `+${p.vibeEarned} Vibe` : p.after === 15 ? 'MAX VIBE' : 'Vibe unchanged'}</p></section><section class="training-recap-development"><h2>SPORTING DEVELOPMENT</h2>${Object.entries(p.changes).map(([attribute,x]) => `<div class="cr-attribute-tile"><span>${esc(attribute)}</span><b>${x.after}</b><p>Rating ${x.before} → ${x.after} · +${x.earned} notches · Progress ${x.progressBefore} → ${x.progressAfter} / 8</p>${trainingNotches(x).replace('</div></div>', `</div><span class="cr-notch-award">+${x.earned}</span></div>`)}</div>`).join('') || '<p>No attribute development earned from these sessions.</p>'}<div class="training-recap-context" ${final ? '' : 'hidden'}>${sessionPreviews(p)}<p>Outing total: +${report.xp} Captain XP</p></div></section></div><nav aria-label="Burner slides">${report.players.map((p,i) => `<button data-recap-page="${i}" aria-label="${esc(p.name)}" aria-current="${i === index}">${i === index ? '●' : '○'}</button>`).join('')}</nav></article><footer class="menu-legend controller-legend"><button data-recap="previous" ${index === 0 ? 'disabled' : ''}>${hint('←','LB')} Previous</button><button data-recap="next" ${index === report.players.length-1 ? 'disabled' : ''}>${hint('→','RB')} Next</button><button data-recap="advance">${hint('Enter','A')} <span data-recap-label>${final ? index === report.players.length-1 ? 'Complete' : 'Continue' : 'Finish Animation'}</span></button><button data-recap="skip">${hint('Esc','B')} Skip Recap</button></footer>`;
    dialog.querySelector<HTMLButtonElement>('[data-recap="advance"]')?.focus({ preventScroll: true });
    const target = dialog.querySelector<HTMLElement>('.cc-award-sprite')!;
    const url = sprite(p.name);
    if (url) {
      target.style.backgroundImage = `url("${url}")`;
      void lineupPreviewSprite(url).then(cropped => {
        if (generation !== run || !target.isConnected || target.querySelector('canvas')) return;
        target.style.backgroundImage = `url("${cropped}")`; target.classList.add('is-cropped');
      }).catch(() => {});
    }
    const reaction = createVibeReactionPlayer(target, p.name, { reduced: final || reduced });
    const atmosphere = mountVibeFanfare(dialog.querySelector<HTMLElement>('.cc-award-character')!, { reduced, reducedFlashing: prefs.reducedFlashing });
    atmosphere.update(final ? p.after : p.before);
    let stopVibe = () => {};
    const sounds: Array<() => void> = [];
    const sound = (stop: (() => void) | undefined) => { if (stop) sounds.push(stop); };
    dispose = () => { sounds.forEach(stop => stop()); stopVibe(); reaction.dispose(); atmosphere.dispose(); };
    const finish = () => {
      if (generation !== run || !dialog.open) return;
      atmosphere.update(p.after); reaction.play(p.after);
      dialog.querySelector<HTMLElement>('.training-recap-context')!.hidden = false;
      const previews = Array.from(dialog.querySelectorAll<HTMLElement>('.training-session-preview'));
      const reveals = reduced ? [] : previews.map((preview, i) => preview.animate([
        { opacity: 0, transform: 'translateX(-24px)' },
        { opacity: 1, transform: 'translateX(0)' },
      ], { duration: 400, delay: i * 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }));
      void Promise.all(reveals.map(a => a.finished)).then(() => {
        if (generation !== run || !dialog.open) return;
        complete = true;
        dialog.querySelector('[data-recap-label]')!.textContent = index === report.players.length - 1 ? 'Complete' : 'Continue';
      }).catch(() => {});
    };
    if (final) { reaction.play(p.after); return; }
    // Shared notch animation uses recorded before/after values and rating rollover.
    void animateNotches(dialog, false, false, '[data-notch-count]', true, true, 0, { reducedFlashing: prefs.reducedFlashing, sound: kind => sound(kind === "upgrade" ? audio.lineupDrop() : audio.notchImpact()) }).then(() => {
      if (generation !== run || !dialog.open) return;
      if (p.after > p.before) sound(audio.vibePositive());
      stopVibe = animateVibeReward(dialog.querySelector('.vibe-reward')!, p.before, p.after, {
        reduced, reducedFlashing: prefs.reducedFlashing,
        sound: () => sound(audio.xpFlame("rollover")), onTierChange: score => atmosphere.update(score), onComplete: finish,
      });
    });
  }
  function action(action: string) {
    if (action === 'skip') dialog.close();
    else if (action === 'advance') {
      if (!complete) render(true);
      else if (index === report.players.length - 1) dialog.close();
      else { index++; render(); }
    } else if (action === 'previous' && index > 0) { index--; render(); }
    else if (action === 'next' && index < report.players.length - 1) { index++; render(); }
  }
  dialog.addEventListener('click', e => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!button || button.disabled) return;
    if (button.dataset.recapPage !== undefined) { index = Number(button.dataset.recapPage); render(); }
    else action(button.dataset.recap ?? '');
  });
  dialog.addEventListener('training-recap-action', e => action((e as CustomEvent<string>).detail));
  dialog.addEventListener('keydown', e => {
    const a = ({ Enter: 'advance', Escape: 'skip', ArrowLeft: 'previous', ArrowRight: 'next' } as Record<string,string>)[e.key];
    if (!a) return;
    e.preventDefault(); e.stopPropagation(); if (!e.repeat) action(a);
  });
  dialog.addEventListener('cancel', e => { e.preventDefault(); dialog.close(); });
  dialog.onclose = () => { ++generation; dispose(); dialog.getAnimations({subtree:true}).forEach(a=>a.cancel()); dialog.remove(); done(); };
  void audio.prepareVibePositive();
  void audio.prepareXpRollover();
  shell.append(dialog); dialog.showModal(); render();
  dialog.querySelector<HTMLButtonElement>('[data-recap="advance"]')?.focus();
}
