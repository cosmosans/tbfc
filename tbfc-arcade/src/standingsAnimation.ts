import { audio } from './matchAudio';

const active = new WeakMap<HTMLElement, () => void>();

/** Animate presentation only; the table DOM already contains the final standings. */
export function animateStandings(board: HTMLElement, previous: number[], colors: Map<number, string>, signal?: AbortSignal): Promise<void> {
  active.get(board)?.();
  const rows = Array.from(board.querySelectorAll<HTMLElement>('tbody tr[data-club]'));
  const current = rows.map(row => Number(row.dataset.club));
  const tops = rows.map(row => row.getBoundingClientRect().top);
  const moving = current.filter((club, index) => previous.indexOf(club) !== index);
  rows.forEach((row, index) => {
    row.querySelector('.cr-table-movement')?.remove();
    const delta = previous.indexOf(current[index]) - index;
    if (!delta) return;
    const arrow = document.createElement('span');
    arrow.className = `cr-table-movement ${delta > 0 ? 'up' : 'down'}`;
    arrow.textContent = delta > 0 ? '▲' : '▼';
    arrow.setAttribute('aria-label', `${delta > 0 ? 'Up' : 'Down'} ${Math.abs(delta)} places`);
    row.querySelector('.cr-crest')?.after(arrow);
  });
  if (signal?.aborted || !moving.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  let finish!: () => void;
  const completed = new Promise<void>(resolve => { finish = resolve; });
  const order: number[] = [];
  // Follow each displaced occupant, starting with TBFC, then any remaining cycles.
  const chain = (club: number) => {
    while (moving.includes(club) && !order.includes(club)) {
      order.push(club);
      club = previous[current.indexOf(club)];
    }
  };
  if (moving.includes(0)) chain(0);
  moving.forEach(chain);
  const animations: Animation[] = [];
  const particles: HTMLElement[] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  let cancelled = false;
  const clean = () => {
    cancelled = true;
    signal?.removeEventListener("abort", clean);
    timers.forEach(clearTimeout);
    animations.forEach(animation => animation.cancel());
    particles.forEach(particle => particle.remove());
    rows.forEach((row, index) => {
      row.style.removeProperty('transform'); row.style.removeProperty('z-index');
      row.querySelector('.position strong')!.textContent = String(index + 1);
    });
    active.delete(board);
    finish();
  };
  active.set(board, clean);
  signal?.addEventListener("abort", clean, { once: true });
  for (const club of order) {
    const index = current.indexOf(club), oldIndex = previous.indexOf(club);
    const row = rows[index], dy = tops[oldIndex] - tops[index];
    const delay = order.indexOf(club) === 0 ? 0 : 120 + order.indexOf(club) * 250;
    const color = colors.get(club) ?? '#e6612e';
    row.querySelector('.position strong')!.textContent = String(oldIndex + 1);
    row.style.zIndex = String(20 - order.indexOf(club));
    animations.push(row.animate([
      {transform: `translateY(${dy}px) scale(1)`, offset: 0},
      {transform: `translateY(${dy}px) scale(1.04)`, offset: 120 / 800},
      {transform: 'translateY(0) scale(1.04)', offset: 620 / 800},
      {transform: 'translateY(2px) scale(1.02,.94)', offset: 680 / 800},
      {transform: 'translateY(-1px) scale(1)', offset: 740 / 800},
      {transform: 'translateY(0) scale(1)', offset: 1},
    ], {duration: 800, delay, fill: 'both', easing: 'ease-in-out'}));
    row.querySelectorAll<HTMLElement>('td').forEach(cell => {
      const base = getComputedStyle(cell).backgroundColor;
      animations.push(cell.animate([
        {backgroundColor: base}, {backgroundColor: color, offset: .15},
        {backgroundColor: color, offset: .78}, {backgroundColor: base},
      ], {duration: 800, delay, fill: 'backwards'}));
    });
    timers.push(setTimeout(() => {
      if (cancelled || !board.isConnected) return;
      row.querySelector('.position strong')!.textContent = String(index + 1);
      audio.tableImpact();
      const rect = row.getBoundingClientRect(), origin = board.getBoundingClientRect();
      for (let i = 0; i < 12; i++) {
        const chip = document.createElement('span');
        chip.className = 'cr-table-chip';
        chip.style.cssText = `left:${rect.left - origin.left + rect.width * Math.random()}px;top:${rect.bottom - origin.top}px;background:${color}`;
        board.append(chip); particles.push(chip);
        const animation = chip.animate([
          {opacity: 1, transform: 'translate(0,0) scale(1)'},
          {opacity: 0, transform: `translate(${(Math.random() - .5) * 70}px,${-15 - Math.random() * 40}px) scale(.2)`},
        ], {duration: 450, easing: 'ease-out'});
        animations.push(animation); animation.onfinish = () => chip.remove();
      }
    }, delay + 620));
  }
  timers.push(setTimeout(clean, 120 + (order.length - 1) * 250 + 1100));
  return completed;
}
