import { audio } from '../matchAudio';
import { wrapIndex } from '../carouselPosition';

export function mountChallengeCarousel(root: HTMLElement) {
  let pages = Array.from(root.querySelectorAll<HTMLElement>('.challenge-page'));
  let pips = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-challenge-page]'));
  const viewport = root.querySelector<HTMLElement>('.challenge-carousel-viewport')!;
  const count = root.querySelector<HTMLElement>('.mode-carousel-count')!;
  const cards = Array.from(root.querySelectorAll<HTMLElement>('.challenge-card'));
  const pipContainer = root.querySelector<HTMLElement>('.mode-carousel-pips')!;
  const filters = ['All Challenges', 'Unlocked', 'Locked'] as const;
  let filter = 0;
  let selected = 0;
  function cycleFilter() {
    filter = (filter + 1) % filters.length;
    const matching = cards.filter(card => filter === 0 || card.classList.contains(filter === 1 ? 'unlocked' : 'locked'));
    const hadPipFocus = pips.includes(document.activeElement as HTMLButtonElement);
    viewport.replaceChildren();
    pipContainer.replaceChildren();
    pages = [];
    pips = [];
    selected = 0;
    for (let offset = 0; offset < matching.length; offset += 12) {
      const index = pages.length;
      const page = document.createElement('div');
      page.className = 'achievement-grid challenge-page';
      page.setAttribute('role', 'group');
      page.setAttribute('aria-roledescription', 'slide');
      page.setAttribute('aria-label', `Page ${index + 1}`);
      page.hidden = index !== 0;
      page.append(...matching.slice(offset, offset + 12));
      viewport.append(page);
      pages.push(page);
      const pip = document.createElement('button');
      pip.type = 'button';
      pip.className = 'mode-carousel-pip';
      pip.dataset.challengePage = String(index);
      pip.setAttribute('aria-label', `Page ${index + 1}`);
      pip.setAttribute('aria-current', String(index === 0));
      pip.onclick = () => select(index);
      pipContainer.append(pip);
      pips.push(pip);
    }
    if (!matching.length) {
      const empty = document.createElement('p');
      empty.className = 'challenge-empty';
      empty.setAttribute('role', 'status');
      empty.textContent = filter === 1 ? 'No unlocked challenges yet.' : 'No locked challenges remaining.';
      viewport.append(empty);
    }
    count.textContent = `${pages.length ? '01' : '00'} / ${String(pages.length).padStart(2, '0')}`;
    root.querySelector<HTMLElement>('[data-challenge-filter-label]')!.textContent = `Filter • ${filters[filter]}`;
    root.querySelectorAll<HTMLButtonElement>('[data-action="challenge-prev"], [data-action="challenge-next"]').forEach(button => { button.disabled = pages.length < 2; });
    if (hadPipFocus) root.closest<HTMLElement>('#main-menu')?.focus({preventScroll: true});
    audio.menu('nav');
  }
  function select(index: number) {
    if (pages.length < 2) return;
    const next = wrapIndex(index, pages.length);
    if (next === selected) return;
    viewport.style.setProperty('--page-enter', index > selected ? '24px' : '-24px');
    selected = next;
    pages.forEach((page, i) => { page.hidden = i !== selected; });
    pips.forEach((pip, i) => pip.setAttribute('aria-current', String(i === selected)));
    if (pips.includes(document.activeElement as HTMLButtonElement)) pips[selected].focus({preventScroll: true});
    count.textContent = `${String(selected + 1).padStart(2, '0')} / ${String(pages.length).padStart(2, '0')}`;
    root.closest<HTMLElement>('#main-menu')?.scrollTo({top: 0});
    audio.menu('nav');
  }
  pips.forEach((pip, i) => { pip.onclick = () => select(i); });
  let touch: {x: number; y: number; id: number} | undefined;
  viewport.onpointerdown = e => {
    if (e.pointerType === 'touch') touch = {x: e.clientX, y: e.clientY, id: e.pointerId};
  };
  viewport.onpointerup = e => {
    if (!touch || touch.id !== e.pointerId) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    touch = undefined;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) select(selected + (dx < 0 ? 1 : -1));
  };
  viewport.onpointercancel = () => { touch = undefined; };
  return { cycleFilter, step: (direction: number) => select(selected + direction) };
}
