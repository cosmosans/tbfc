import { audio } from "../matchAudio";
import { wrapIndex } from "../carouselPosition";
import { setChallengeVerified } from "./ui";

export function mountChallengeCarousel(root: HTMLElement) {
  let pages = Array.from(root.querySelectorAll<HTMLElement>(".challenge-page"));
  let pips = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-challenge-page]"),
  );
  const viewport = root.querySelector<HTMLElement>(
    ".challenge-carousel-viewport",
  )!;
  const count = root.querySelector<HTMLElement>(".mode-carousel-count")!;
  const cards = Array.from(
    root.querySelectorAll<HTMLElement>(".challenge-card"),
  );
  for (const checkbox of root.querySelectorAll<HTMLInputElement>(
    "[data-challenge-verify]",
  )) {
    checkbox.onchange = () => {
      const card = checkbox.closest<HTMLElement>(".challenge-card");
      if (!card?.dataset.challengeId) return;
      if (!setChallengeVerified(card.dataset.challengeId, checkbox.checked)) {
        checkbox.checked = !checkbox.checked;
        return;
      }
      card.dataset.challengeStatus = checkbox.checked
        ? "Verified"
        : card.dataset.challengeBaseStatus;
      card.querySelector<HTMLElement>(
        ".challenge-development-status",
      )!.textContent = `Status: ${card.dataset.challengeStatus}`;
      rebuild();
      audio.menu("nav");
    };
  }
  const pipContainer = root.querySelector<HTMLElement>(".mode-carousel-pips")!;
  const categorySelect = root.querySelector<HTMLSelectElement>(
    "[data-challenge-category-filter]",
  );
  let category = "";
  const statusSelect = root.querySelector<HTMLSelectElement>(
    "[data-challenge-status-filter]",
  );
  let status = "";
  if (statusSelect)
    statusSelect.onchange = () => {
      status = statusSelect.value;
      selected = 0;
      rebuild();
      audio.menu("nav");
    };
  if (categorySelect)
    categorySelect.onchange = () => {
      category = categorySelect.value;
      selected = 0;
      rebuild();
      audio.menu("nav");
    };
  const filters = ["All", "Completed", "Locked"] as const;
  const sorts = ["Name", "Progress", "Date Completed"] as const;
  let sort = 2;
  let filter = 0;
  let selected = 0;
  function cycleFilter() {
    filter = (filter + 1) % filters.length;
    selected = 0;
    rebuild();
    audio.menu("nav");
  }
  function cycleSort() {
    sort = (sort + 1) % sorts.length;
    rebuild();
    audio.menu("nav");
  }
  function rebuild() {
    const matching = cards
      .filter((card) => !status || card.dataset.challengeStatus === status)
      .filter(
        (card) => !category || card.dataset.challengeCategory === category,
      )
      .filter(
        (card) =>
          filter === 0 ||
          card.classList.contains(filter === 1 ? "unlocked" : "locked"),
      )
      .sort((a, b) => {
        const byName = () =>
          (a.querySelector("h2")?.textContent ?? "").localeCompare(
            b.querySelector("h2")?.textContent ?? "",
            "en",
            { sensitivity: "base" },
          );
        if (sort === 1) {
          const completed =
            Number(b.classList.contains("unlocked")) -
            Number(a.classList.contains("unlocked"));
          if (completed) return completed;
          const progress = (card: HTMLElement) => {
            const value = Number(card.dataset.challengeProgress) || 0;
            return value >= 1 ? value : 0;
          };
          return progress(b) - progress(a) || byName();
        }
        if (sort === 2) {
          const timestamp = (card: HTMLElement) =>
            Date.parse(card.dataset.challengeCompleted ?? "") || 0;
          // Completed challenges come first, newest to oldest. The remaining
          // challenges have no date and sort alphabetically by name.
          return timestamp(b) - timestamp(a) || byName();
        }
        return byName();
      });
    const hadPipFocus = pips.includes(
      document.activeElement as HTMLButtonElement,
    );
    viewport.replaceChildren();
    pipContainer.replaceChildren();
    pages = [];
    pips = [];
    selected = Math.min(
      selected,
      Math.max(0, Math.ceil(matching.length / 12) - 1),
    );
    for (let offset = 0; offset < matching.length; offset += 12) {
      const index = pages.length;
      const page = document.createElement("div");
      page.className = "achievement-grid challenge-page";
      page.setAttribute("role", "group");
      page.setAttribute("aria-roledescription", "slide");
      page.setAttribute("aria-label", `Page ${index + 1}`);
      page.hidden = index !== selected;
      page.append(...matching.slice(offset, offset + 12));
      viewport.append(page);
      pages.push(page);
      const pip = document.createElement("button");
      pip.type = "button";
      pip.className = "mode-carousel-pip";
      pip.dataset.challengePage = String(index);
      pip.setAttribute("aria-label", `Page ${index + 1}`);
      pip.setAttribute("aria-current", String(index === selected));
      pip.onclick = () => select(index);
      pipContainer.append(pip);
      pips.push(pip);
    }
    if (!matching.length) {
      const empty = document.createElement("p");
      empty.className = "challenge-empty";
      empty.setAttribute("role", "status");
      empty.textContent =
        category || status
          ? "No challenges match these filters."
          : filter === 1
            ? "No completed challenges yet."
            : filter === 2
              ? "No locked challenges available."
              : "No challenges available.";
      viewport.append(empty);
    }
    count.textContent = `${pages.length ? selected + 1 : 0} / ${pages.length}`;
    root.querySelector<HTMLElement>(
      "[data-challenge-filter-label]",
    )!.textContent = `Filter • ${filters[filter]}`;
    root.querySelector<HTMLElement>(
      "[data-challenge-sort-label]",
    )!.textContent = `Sort • ${sorts[sort]}`;
    root
      .querySelectorAll<HTMLButtonElement>(
        '[data-action="challenge-prev"], [data-action="challenge-next"]',
      )
      .forEach((button) => {
        button.disabled = pages.length < 2;
      });
    if (hadPipFocus)
      root.closest<HTMLElement>("#main-menu")?.focus({ preventScroll: true });
  }
  function select(index: number) {
    if (pages.length < 2) return;
    const next = wrapIndex(index, pages.length);
    if (next === selected) return;
    viewport.style.setProperty(
      "--page-enter",
      index > selected ? "24px" : "-24px",
    );
    selected = next;
    pages.forEach((page, i) => {
      page.hidden = i !== selected;
    });
    pips.forEach((pip, i) =>
      pip.setAttribute("aria-current", String(i === selected)),
    );
    if (pips.includes(document.activeElement as HTMLButtonElement))
      pips[selected].focus({ preventScroll: true });
    count.textContent = `${selected + 1} / ${pages.length}`;
    root.closest<HTMLElement>("#main-menu")?.scrollTo({ top: 0 });
    audio.menu("nav");
  }
  pips.forEach((pip, i) => {
    pip.onclick = () => select(i);
  });
  let touch: { x: number; y: number; id: number } | undefined;
  viewport.onpointerdown = (e) => {
    if (e.pointerType === "touch")
      touch = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  viewport.onpointerup = (e) => {
    if (!touch || touch.id !== e.pointerId) return;
    const dx = e.clientX - touch.x,
      dy = e.clientY - touch.y;
    touch = undefined;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy))
      select(selected + (dx < 0 ? 1 : -1));
  };
  viewport.onpointercancel = () => {
    touch = undefined;
  };
  rebuild();
  return {
    cycleFilter,
    cycleSort,
    step: (direction: number) => select(selected + direction),
  };
}
