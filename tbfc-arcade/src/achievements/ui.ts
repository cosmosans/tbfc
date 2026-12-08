import "../modeCarousel.css";
import { challengeBadges } from "./badges.ts";
import { alertTiming, createAlertQueue } from "./alertQueue.ts";
import { audio } from "../matchAudio.ts";
import { definitions, readState, emptyState } from "./engine.ts";
import { eligibilityIndicator, type Context } from "./eligibility.ts";
import "./achievements.css";
import unlockMarkup from "./unlock.html?raw";
import { masteryRequirements } from "./mastery.ts";
import { challengeProgress } from "./progress.ts";
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export function indicatorElement(context: Context) {
  const status = eligibilityIndicator(context),
    node = document.createElement("p");
  node.className = "achievement-eligibility";
  node.dataset.state = status.state;
  node.setAttribute("role", "status");
  node.textContent = `${status.label} · ${status.reason}`;
  return node;
}
export const developerModeKey = "tbfc.developerMode";
export const verifiedChallengesKey = "tbfc.verifiedChallenges";
export function verifiedChallenges(): Record<string, true> {
  try {
    const saved = JSON.parse(
      localStorage.getItem(verifiedChallengesKey) ?? "{}",
    );
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  } catch {
    return {};
  }
}
export function challengeStatus(d: (typeof definitions)[number]) {
  return d.developmentStatus === "Verified" || verifiedChallenges()[d.id]
    ? "Verified"
    : d.developmentStatus;
}
export function setChallengeVerified(id: string, verified: boolean) {
  const saved = verifiedChallenges();
  if (verified) saved[id] = true;
  else delete saved[id];
  try {
    localStorage.setItem(verifiedChallengesKey, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}
export function isLocalChallengePreview() {
  return (
    typeof location !== "undefined" &&
    ["localhost", "127.0.0.1", "[::1]", "::1"].includes(location.hostname) &&
    (typeof localStorage === "undefined" ||
      localStorage.getItem(developerModeKey) !== "off")
  );
}
export function achievementsMarkup() {
  let state = emptyState(),
    error = "";
  try {
    state = readState(localStorage);
  } catch (e) {
    error = String(e);
  }
  const live = definitions.filter(
      (d) => d.live && ["Testing", "Verified"].includes(challengeStatus(d)),
    ),
    active = definitions.filter((d) =>
      isLocalChallengePreview()
        ? d.live || d.status === "Approved" || d.id.startsWith("CM-")
        : live.includes(d),
    ),
    earned = live.filter((d) => state.unlocked[d.id]).length;
  const categoryFilter = isLocalChallengePreview()
    ? `<label class="challenge-category-filter">Category <select data-challenge-category-filter><option value="">All categories</option>${[
        ...new Set(active.map((d) => d.category)),
      ]
        .sort((a, b) => a.localeCompare(b))
        .map(
          (category) =>
            `<option value="${escape(category)}">${escape(category)}</option>`,
        )
        .join(
          "",
        )}</select></label><label class="challenge-category-filter">Status <select data-challenge-status-filter><option value="">All</option>${["Needs Implementation", "In Progress", "Testing", "Verified"].map((status) => `<option value="${status}">${status}</option>`).join("")}</select></label>`
    : "";
  const pages = Array.from(
    { length: Math.ceil(active.length / 12) },
    (_, index) =>
      `<div class="achievement-grid challenge-page" role="group" aria-roledescription="slide" aria-label="Page ${index + 1}" ${index ? "hidden" : ""}>${challengeCardsMarkup(active.slice(index * 12, index * 12 + 12), state)}</div>`,
  );
  return `<h1 id="menu-title">Challenges</h1><div class="achievement-list" role="region" aria-label="Challenges" tabindex="0"><div class="achievement-summary"><p>${earned} / ${live.length} Unlocked</p>${error ? `<p role="alert">${escape(error)}</p>` : ""}<p>Challenges unlock as you earn them in eligible matches. More challenges are in development.</p><div style="display:flex; align-items:center; gap:0.65rem;">${categoryFilter}</div></div><div class="challenge-carousel-viewport" aria-roledescription="carousel" aria-label="Challenge pages">${pages.join("")}</div><div class="mode-carousel-position"><div class="mode-carousel-pips" aria-label="Choose challenge page">${pages.map((_, index) => `<button type="button" class="mode-carousel-pip" data-challenge-page="${index}" aria-label="Page ${index + 1}" aria-current="${index === 0}"></button>`).join("")}</div><span class="mode-carousel-count" role="status" aria-live="polite">${pages.length ? 1 : 0} / ${pages.length}</span></div></div>`;
}
/** Shared card rendering for the catalog and the artwork preview. */
export function challengeCardsMarkup(
  active: typeof definitions,
  state = emptyState(),
) {
  const revealSecrets = isLocalChallengePreview();
  return active
    .map((d) => {
      const inDevelopment = revealSecrets && !d.live && (d.status === "Approved" || d.id.startsWith("CM-"));
      const date = state.unlocked[d.id],
        secret = d.hidden && !date && !revealSecrets;
      const requirements = masteryRequirements[d.id];
      const progress = secret ? null : challengeProgress(d.id, state);
      const progressBar = progress
        ? `<div class="challenge-progress"><progress max="${progress.target}" value="${progress.current}" aria-label="${escape(d.name)} progress" aria-valuetext="${progress.current} of ${progress.target}${d.id === "EXP-053" ? " metres" : ""}"></progress><span class="challenge-progress-count" aria-hidden="true">${progress.current}/${progress.target}${d.id === "EXP-053" ? " m" : ""}</span></div>`
        : "";
      const checklist =
        requirements && !secret
          ? `<details class="challenge-requirements"><summary>Requirements ${requirements.filter((id) => state.unlocked[id]).length} / ${requirements.length}</summary><ul>${requirements.map((id) => `<li>${state.unlocked[id] ? "✓ " : ""}${escape(definitions.find((item) => item.id === id)?.name ?? `Unavailable challenge (${id})`)}</li>`).join("")}</ul></details>`
          : "";
      const badge = challengeBadges[d.id];
      const status = challengeStatus(d);
      return `<section class="challenge-card ${date ? "unlocked" : "locked"}${secret ? " secret" : ""}${inDevelopment ? " in-development" : ""}" data-challenge-id="${escape(d.id)}" data-challenge-category="${escape(d.category ?? "")}"${revealSecrets ? ` data-challenge-status="${escape(status)}" data-challenge-base-status="${escape(d.developmentStatus)}"` : ""} data-challenge-progress="${challengeProgress(d.id, state)?.percent ?? 0}" data-challenge-completed="${escape(date ?? "")}">${badge ? `<img class="challenge-card-badge" src="${badge}" alt="" width="96" height="96">` : ""}<div class="challenge-card-content"><h2>${secret ? "Secret challenge" : escape(d.name)}</h2><p>${secret ? "Explore the arcade to discover this challenge." : escape(d.condition)}</p>${inDevelopment ? `<span class="challenge-development-label">In development · Not yet earnable</span>` : ""}${revealSecrets ? `<span class="challenge-development-status">Status: ${escape(status)}</span>${d.live && d.developmentStatus !== "Verified" ? `<label class="challenge-verify"><input type="checkbox" data-challenge-verify ${status === "Verified" ? "checked" : ""}> Verified</label>` : ""}` : ""}${checklist}${progressBar}</div></section>`;
    })
    .join("");
}
export function appendUnlocks(
  parent: HTMLElement,
  ids: string[],
  error?: string,
) {
  if (!ids.length && !error) return;
  const template = document.createElement("template");
  template.innerHTML = unlockMarkup;
  const section = template.content.querySelector<HTMLElement>("section")!;
  const heading = section.querySelector<HTMLElement>("[data-unlock-heading]")!;
  heading.textContent = error
    ? "Challenge progress could not be saved"
    : ids.length === 1
      ? "Challenge complete"
      : "Challenges complete";
  const items = section.querySelector<HTMLElement>("[data-unlock-items]")!;
  for (const id of ids) {
    const d = definitions.find((d) => d.id === id);
    if (!d) continue;
    const item = document.createElement("div");
    item.className = "challenge-complete-item";
    const name = document.createElement("strong");
    name.className = "challenge-complete-name";
    name.textContent = d.name;
    const description = document.createElement("p");
    description.className = "challenge-complete-description";
    description.textContent = d.condition;
    const copy = document.createElement("div");
    copy.className = "challenge-complete-copy";
    copy.append(name, description);
    const badge = challengeBadges[id];
    if (badge) {
      const image = document.createElement("img");
      image.className = "challenge-unlock-badge";
      image.src = badge;
      image.alt = "";
      image.width = 80;
      image.height = 80;
      item.classList.add("has-badge");
      item.append(image);
    }
    item.append(copy);
    items.append(item);
  }
  if (error) {
    const p = document.createElement("p");
    p.textContent =
      "Your existing challenges are preserved. Check browser storage availability.";
    section.append(p);
  }
  parent.append(section);
}

/** Independent, non-modal alerts shared by real matches and the debug preview. */
export function createChallengeAlerts() {
  let host: HTMLElement | undefined;
  let observer: MutationObserver | undefined;
  let frame = 0;
  let stopSound: (() => void) | undefined;
  const errors = new Set<string>();
  function fitName() {
    if (!host?.isConnected) return;
    const name = host.querySelector<HTMLElement>(".challenge-complete-name");
    const copy = name?.parentElement;
    if (!name || !copy) return;
    host.style.removeProperty("width");
    name.style.removeProperty("font-size");
    const fontSize = parseFloat(getComputedStyle(name).fontSize);
    const measure = name.cloneNode(true) as HTMLElement;
    measure.style.cssText =
      "position:absolute;visibility:hidden;width:max-content;animation:none;white-space:nowrap";
    copy.append(measure);
    const naturalWidth = measure.offsetWidth;
    measure.remove();
    const inset = parseFloat(getComputedStyle(host).left) || 16;
    const available = document.documentElement.clientWidth - inset * 2;
    const desired = host.offsetWidth - copy.clientWidth + naturalWidth + 2;
    host.style.width = `${Math.min(available, Math.max(host.offsetWidth, desired))}px`;
    if (naturalWidth > copy.clientWidth) {
      name.style.fontSize = `${(fontSize * (copy.clientWidth - 2)) / naturalWidth}px`;
    }
  }
  function promote() {
    if (!host?.isConnected || !host.childElementCount) return;
    // A manual popover stays above full-time/pause dialogs without taking focus.
    if (typeof host.showPopover === "function") {
      if (host.matches(":popover-open")) host.hidePopover();
      host.showPopover();
    }
  }
  function remove() {
    window.removeEventListener("resize", fitName);
    stopSound?.();
    stopSound = undefined;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    observer = undefined;
    host?.remove();
    host = undefined;
  }
  const queue = createAlertQueue<{ id?: string; error?: string }>({
    show(item) {
      host = document.createElement("div");
      host.className = "challenge-alert-host";
      host.style.setProperty("--burst-enter", `${alertTiming.enter}ms`);
      host.style.setProperty("--burst-exit", `${alertTiming.exit}ms`);
      if (item.error) host.classList.add("is-error");
      host.setAttribute("popover", "manual");
      document.body.append(host);
      appendUnlocks(host, item.id ? [item.id] : [], item.error);
      const alertSection = host.querySelector(".achievement-results");
      const alertBadge = host.querySelector(".challenge-unlock-badge");
      if (alertSection && alertBadge) alertSection.prepend(alertBadge);
      if (!item.error) {
        const effects = document.createElement("div");
        effects.className = "challenge-burst-effects";
        effects.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 16; i++) {
          const spark = document.createElement("i");
          spark.className = "challenge-burst-spark";
          const angle = (i * Math.PI) / 8;
          spark.style.setProperty("--spark-x", `${Math.cos(angle) * 190}px`);
          spark.style.setProperty("--spark-y", `${Math.sin(angle) * 75}px`);
          spark.style.setProperty("--spark-delay", `${(i % 3) * 25}ms`);
          effects.append(spark);
        }
        for (let i = 0; i < 9; i++) {
          const ember = document.createElement("i");
          ember.className = "challenge-burst-ember";
          ember.style.left = `${8 + i * 10.5}%`;
          ember.style.setProperty("--ember-drift", `${i % 2 ? 12 : -12}px`);
          ember.style.setProperty(
            "--ember-delay",
            `${alertTiming.enter + Math.random() * 1400}ms`,
          );
          ember.style.setProperty(
            "--ember-duration",
            `${1400 + Math.random() * 700}ms`,
          );
          effects.append(ember);
        }
        host.append(effects);
      }
      frame = requestAnimationFrame(() => {
        promote();
        fitName();
        window.addEventListener("resize", fitName);
        void document.fonts.ready.then(fitName);
        if (!item.error) stopSound = audio.challengeUnlock();
      });
      observer = new MutationObserver((records) => {
        if (
          records.some(
            (record) =>
              record.target instanceof HTMLDialogElement && record.target.open,
          )
        )
          promote();
      });
      observer.observe(document.body, {
        subtree: true,
        attributes: true,
        attributeFilter: ["open"],
      });
    },
    leave() {
      host?.classList.add("is-leaving");
    },
    remove,
  });
  return {
    show(ids: string[], error?: string) {
      const items: { id?: string; error?: string }[] = ids
        .filter((id) => definitions.some((d) => d.id === id))
        .map((id) => ({ id }));
      if (error && !errors.has(error)) {
        errors.add(error);
        items.push({ error });
      }
      queue.push(items);
    },
    clear() {
      queue.clear();
      errors.clear();
    },
  };
}
let matchAlerts: ReturnType<typeof createChallengeAlerts> | undefined;
export function showChallengeAlerts(ids: string[], error?: string) {
  if (!ids.length && !error) return;
  (matchAlerts ??= createChallengeAlerts()).show(ids, error);
}

// Career persistence stays independent of the DOM and asset-heavy alert renderer.
if (typeof window !== "undefined") window.addEventListener("tbfc:career-challenges", event => {
  const result = (event as CustomEvent<{unlocked:string[]; error?:string}>).detail;
  showChallengeAlerts(result.unlocked, result.error);
});
