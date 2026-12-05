import {carouselStick} from "./carouselStick";
import { applyMenuPhotos } from "./mainMenuPhotos";
import { mountLaunchSettings, launchSettingsMarkup } from "./launchSettings";
import { mountChallengeCarousel } from "./achievements/carousel";
import { mountChallengePreview } from "./achievements/preview";
import {
  achievementsMarkup,
  developerModeKey,
  isLocalChallengePreview,
} from "./achievements/ui";
import { audio } from "./matchAudio";
import { reveal, padBadge } from "./screenUI";
import type { MenuMusic } from "./menuMusic";
import ArcadeLogo from "../../src/img/arcade-logo.png?url";
import { loadingScreen, loadingReady, loadingMinimumMs } from "./loading";
import { menuPad, menuDirection, padStatus } from "./menuPad";
import careerClip from "./art/stadium-previews/grant-park-career.mp4?url";
import careerPoster from "./art/stadium-previews/grant-park-career.jpg?url";
import { menuCursor } from "./menuCursor";
import changeLog from "./changeLog.html?raw";
import css from "./mainMenu.css?inline";

import { grounds, stadiumName, type StadiumId } from "./stadiumSelect";

const introTimes = ["Day", "Evening", "Night"] as const;

function latestUpdateMarkup(index = 0) {
  const notes = document.createElement("template");
  notes.innerHTML = changeLog;
  const entries = Array.from(
    notes.content.querySelectorAll(".menu-release-notes section li"),
  ).slice(0, 10);
  const entry = entries[index];
  const loggedAt = entry?.getAttribute("data-updated-at");
  const loggedDate = loggedAt ? new Date(loggedAt) : null;
  const loggedTime = loggedDate && Number.isFinite(loggedDate.getTime())
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(loggedDate)
    : "";
  const tags = entry?.querySelector(".change-tags")?.outerHTML ?? "";
  const copy = entry?.cloneNode(true) as HTMLElement | undefined;
  copy?.querySelector(".change-tags")?.remove();
  const text = copy?.textContent?.trim() ?? "More updates coming soon.";
  const summary =
    entry?.getAttribute("data-menu-summary") ??
    (text.length > 600
      ? text.slice(0, 597).replace(/\s+\S*$/, "") + "…"
      : text);
  const safe = document.createElement("span");
  safe.textContent = summary;
  return `<article class="home-updates" aria-label="Recent updates">
    <button class="home-update-open" data-action="changeLog"><span class="home-update-title">Around the Turf</span><span class="home-update-story"><span class="home-update-slide"><span class="home-update-date">${entry?.closest("section")?.querySelector("time")?.textContent ?? ""}${loggedTime ? ` · ${loggedTime}` : ""}</span><span class="home-update-copy" aria-live="polite">${safe.innerHTML}</span>${tags}</span></span><span class="home-update-link">Full change log ↗</span>
    <span class="home-update-controls" aria-label="Right stick to browse updates">${padBadge("RS")}<span class="home-pips" aria-hidden="true">${entries.map((_, i) => `<i class="${i === index ? "active" : ""}"></i>`).join("")}</span></span></button>
  </article>`;
}

function homeTilesMarkup() {
  const tiles = [
    ["kick", "Kick Off", "Your field. Your rules."],
    ["career", "Career Mode", "Become a club legend."],
    ["practice", "Practice", "Hang out. Find your touch."],
    ["achievements", "Challenges", "Give them something to talk about."],
    ["settings", "Settings", "Make yourself at home."],
  ];
  return `<nav class="home-grid" aria-label="Main menu">${tiles.map(([action, label, description]) => `<button class="home-tile home-tile--${action}" data-action="${action}"><span class="home-tile-caption"><strong>${label}</strong><small>${description}</small></span></button>`).join("")}${latestUpdateMarkup()}</nav>`;
}

export type Destination =
  | "career"
  | "match"
  | "practice"
  | "celebrations"
  | "simulate"
  | "penalties"
  | "burnLab"
  | "stadiumTest"
  | "gulchTest"
  | { kind: "matchIntro"; venue: StadiumId; time: (typeof introTimes)[number] }
  | "weatherLab"
  | "keeperLab"
  | "proCameraMatch"
  | "curveLab"
  | "spriteViewer";

export function mountMenuBackdrop(mode: "menu" | "career" = "menu") {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  if (mode === "career") {
    const shot = document.createElement("video");
    shot.className = "career-backdrop";
    shot.inert = true;
    shot.setAttribute("aria-hidden", "true");
    shot.poster = careerPoster;
    shot.muted = shot.loop = shot.playsInline = true;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const playback = () => {
      if (motion.matches || document.hidden) shot.pause();
      else {
        if (!shot.hasAttribute("src")) shot.src = careerClip;
        void shot.play().catch(() => {});
      }
    };
    document.body.append(shot);
    playback();
    motion.addEventListener("change", playback);
    document.addEventListener("visibilitychange", playback);
    return Object.assign(
      () => {
        motion.removeEventListener("change", playback);
        document.removeEventListener("visibilitychange", playback);
        shot.pause();
        shot.remove();
        shot.removeAttribute("src");
        shot.load();
        style.remove();
      },
      { ready: Promise.resolve() },
    );
  }
  let feed: HTMLIFrameElement | undefined;
  let finishReady = () => {};
  const ready = new Promise<void>((resolve) => {
    finishReady = resolve;
  });
  let observer: MutationObserver | undefined;
  let fallback = 0;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    feed = document.createElement("iframe");
    const url = new URL(location.href);
    url.searchParams.set("broadcast", "1");
    feed.src = url.href;
    feed.className = "menu-broadcast";
    feed.title = "Background match";
    feed.inert = true;
    feed.tabIndex = -1;
    feed.setAttribute("aria-hidden", "true");
    document.body.append(feed);
    observer = new MutationObserver(() => {
      if (!feed?.classList.contains("feed-live")) return;
      observer?.disconnect();
      clearTimeout(fallback);
      finishReady();
    });
    observer.observe(feed, { attributes: true, attributeFilter: ["class"] });
    // If the demo cannot render, keep the menu usable rather than loading forever.
    fallback = window.setTimeout(() => {
      observer?.disconnect();
      feed?.remove();
      finishReady();
    }, 15000);
  } else finishReady();
  const remove = () => {
    observer?.disconnect();
    clearTimeout(fallback);
    feed?.remove();
    style.remove();
  };
  return Object.assign(remove, { ready });
}

export function mainMenu(
  music: MenuMusic,
  backdropReady: Promise<void> = Promise.resolve(),
  initialMenu:
    | "menu"
    | "debug"
    | Extract<Destination, { kind: "matchIntro" }> = "menu",
  requireStartupInput = false,
): Promise<Destination> {
  const debugMenuEnabled = ["localhost", "127.0.0.1", "[::1]"].includes(
    location.hostname,
  );
  const root = document.createElement("section");
  root.id = "main-menu";
  root.tabIndex = -1; // Keep keyboard input available while loading.
  root.setAttribute("aria-labelledby", "menu-title");
  const shell = document.createElement("div");
  shell.className = "menu-shell";
  root.append(shell);
  document.body.append(root);
  const main = document.querySelector("main")!;
  main.inert = true;

  return new Promise((resolve) => {
    let frame = 0;
    let changeLogCursor: ReturnType<typeof menuCursor> | undefined;
    let updateIndex = 0;
    const updateStick = carouselStick();
    let finishUpdateSlide = () => {};
    let scrollTime = 0;
    let scrollVelocity = 0;
    let changeLogOrigin: "menu" | "settings" = "settings";
    let controlsDialog: HTMLDialogElement | null = null;
    let challengeCarousel:
      | ReturnType<typeof mountChallengeCarousel>
      | undefined;
    let closeChallengePreview: (() => void) | undefined;
    let closeLoadingWorkshop: (() => void) | undefined;
    let renderSettings: ReturnType<typeof mountLaunchSettings> | undefined;
    let controllerStatus: HTMLElement | null = null;
    let loadingComplete = false;
    let loadingAHeld = false;
    let screen:
      | "loading"
      | "menu"
      | "settings"
      | "debug"
      | "introWorkshop"
      | "introTime"
      | "changeLog"
      | "achievements"
      | "challengePreview"
      | "loadingWorkshop"
      | "menuPhotoWorkshop";
    let introField: StadiumId =
      typeof initialMenu === "object" ? initialMenu.venue : "school";
    const openedAt = performance.now();
    const title =
      '<div class="menu-title" id="menu-title"><div class="menu-logo"><img src="' +
      ArcadeLogo +
      '" alt="Turf Burners Arcade"></div><div class="menu-early-access">EARLY ACCESS</div></div>';

    function audioButton(
      action: "music" | "sound" | "developer-mode",
      label: string,
      on: boolean,
    ) {
      return `<button data-action="${action}" aria-label="${label}" aria-pressed="${on}"><span>${label} <span class="menu-toggle-state">${on ? "On" : "Off"}</span></span></button>`;
    }
    function draw(next: typeof screen, returnFocus = "first") {
      if (
        (next === "debug" || next === "challengePreview") &&
        !debugMenuEnabled
      )
        next = "menu";
      if (screen && screen !== "loading")
        audio.menu(next === "menu" ? "nav" : "success");
      renderSettings?.dispose();
      renderSettings = undefined;
      closeChallengePreview?.();
      closeChallengePreview = undefined;
      closeLoadingWorkshop?.();
      closeLoadingWorkshop = undefined;
      challengeCarousel = undefined;
      changeLogCursor?.destroy();
      changeLogCursor = undefined;
      scrollTime = 0;
      scrollVelocity = 0;
      finishUpdateSlide();
      updateStick(0, performance.now());
      screen = next;
      root.dataset.screen = next;
      root.scrollTop = 0;
      if (next === "menuPhotoWorkshop") {
        shell.textContent = "Opening menu photo editor…";
        void import("./mainMenuPhotoWorkshop").then(
          ({ mainMenuPhotoWorkshop }) => {
            if (screen !== "menuPhotoWorkshop" || !root.isConnected) return;
            closeLoadingWorkshop = mainMenuPhotoWorkshop(shell, () =>
              draw("debug", "menuPhotoWorkshop"),
            );
          },
        );
        return;
      }
      if (next === "loadingWorkshop") {
        shell.textContent = "Opening loading-screen editor…";
        void import("./loadingWorkshop").then(({ loadingWorkshop }) => {
          if (screen !== "loadingWorkshop" || !root.isConnected) return;
          closeLoadingWorkshop = loadingWorkshop(shell, () =>
            draw("debug", "loadingWorkshop"),
          );
        });
        return;
      }
      if (next === "loading") shell.replaceChildren(loadingScreen());
      if (next === "menu")
        shell.innerHTML =
          title +
          homeTilesMarkup() +
          (debugMenuEnabled
            ? '<button class="home-debug" data-action="debug">Debug</button>'
            : "");
      if (next === "debug")
        shell.innerHTML =
          '<h1 id="menu-title">Debug</h1><nav aria-label="Debug"><button data-action="challengePreview">Challenge Unlock Preview</button><button data-action="loadingWorkshop">Loading Screens</button><button data-action="menuPhotoWorkshop">Main Menu Photos</button><button data-action="spriteViewer">Sprite Viewer</button><button data-action="celebrations">Goal Celebrations</button><button data-action="introWorkshop">Match Intros</button><button data-action="weatherLab">Weather Playground</button><button data-action="curveLab">Shooting Playground</button><button data-action="proCameraMatch">Pro Camera Match</button></nav>';
      if (next === "introWorkshop")
        shell.innerHTML = `<h1 id="menu-title">Match Intros</h1><nav aria-label="Choose field">${grounds.map((g) => `<button data-action="${g.id}">${g.name}</button>`).join("")}</nav>`;
      if (next === "introTime")
        shell.innerHTML = `<h1 id="menu-title">${stadiumName(introField)} Intro</h1><nav aria-label="Choose time of day">${introTimes.map((t) => `<button data-action="${t}">${t}</button>`).join("")}</nav>`;
      if (next === "changeLog") {
        shell.innerHTML = changeLog;
        changeLogCursor = menuCursor(root);
      }
      if (next === "challengePreview")
        closeChallengePreview = mountChallengePreview(shell);
      if (next === "achievements") {
        shell.innerHTML = achievementsMarkup();
      }
      if (next === "settings") {
        shell.innerHTML = launchSettingsMarkup();
        renderSettings = mountLaunchSettings(
          shell,
          music,
          debugMenuEnabled
            ? audioButton(
                "developer-mode",
                "Developer Mode",
                isLocalChallengePreview(),
              )
            : "",
        );
        changeLogCursor = menuCursor(root);
      }
      if (next !== "loading") {
        const canBack = next !== "menu";
        const isScrollingPage = next === "changeLog" || next === "achievements";
        const backControl = canBack
          ? `<button data-action="back">${padBadge("B")} Back</button>`
          : "";
        const navigationControls =
          next === "achievements"
            ? `<span>${padBadge("LS")} Page / Scroll</span><span class="mode-carousel-jump"><button data-action="challenge-prev" aria-label="Jump back three challenge pages">${padBadge("LB")}</button><button data-action="challenge-next" aria-label="Jump forward three challenge pages">${padBadge("RB")}</button><span>Jump</span></span><button data-action="challenge-filter">${padBadge("X")} <span data-challenge-filter-label>Filter • All Challenges</span></button><button data-action="challenge-sort">${padBadge("Y")} <span data-challenge-sort-label>Sort • NAME</span></button>${backControl}`
            : next === "settings"
              ? `${backControl}<span>${padBadge("LS")} Cursor</span><span>${padBadge("RS")} Scroll</span><span>${padBadge("A")} Select</span><span>${padBadge("LB")} ${padBadge("RB")} Category</span><span>${padBadge("X")} Compare Clean</span>`
              : isScrollingPage
                ? `<span>${padBadge("LS")} Cursor</span><span>${padBadge("RS")} Scroll</span><span>${padBadge("A")} Select</span>${backControl}`
                : `${backControl}<span>${padBadge("LS")} ${next === "menu" ? "Cursor" : "Move"}</span><span>${padBadge("A")} Select</span>`;
        shell.insertAdjacentHTML(
          "beforeend",
          `<div class="menu-legend controller-legend ${next === "achievements" ? "ko-mode-legend" : ""}" aria-label="Menu controls">${navigationControls}</div>`,
        );
      }
      if (next === "menu") {
        changeLogCursor = menuCursor(root);
        applyMenuPhotos(shell);
        shell.insertAdjacentHTML(
          "beforeend",
          '<small class="menu-controller" role="status"></small>',
        );
        shell.querySelector(".home-updates")!.outerHTML =
          latestUpdateMarkup(updateIndex);
      }
      controllerStatus = shell.querySelector(".menu-controller");
      // The carousel's initial sort updates the legend labels, so mount after
      // the controls have been inserted into the shell.
      if (next === "achievements")
        challengeCarousel = mountChallengeCarousel(shell);
      if (next === "achievements" || next === "changeLog")
        root.focus({ preventScroll: true });
      else
        shell
          .querySelector<HTMLButtonElement>(
            returnFocus === "first"
              ? "button:enabled"
              : '[data-action="' + returnFocus + '"]',
          )
          ?.focus({ preventScroll: true });
      if (next !== "loading")
        reveal(shell, ".menu-title img,.menu-title>div,:scope>h1,button");
      if (next === "menu") {
        const brand = shell.querySelector<HTMLElement>(".menu-title span");
        const arcade = shell.querySelector<HTMLElement>(".menu-title h1");
        if (!brand || !arcade) return;
        const alignTitle = () => {
          arcade.style.transform = "none";
          arcade.style.transform = `scaleX(${brand.getBoundingClientRect().width / arcade.getBoundingClientRect().width})`;
        };
        void document.fonts.ready.then(alignTitle);
      }
    }
    function leave(destination: Destination) {
      audio.menu("success");
      cancelAnimationFrame(frame);
      changeLogCursor?.destroy();
      renderSettings?.dispose();
      renderSettings = undefined;
      closeChallengePreview?.();
      root.remove();
      main.inert = false;
      resolve(destination);
    }
    shell.onpointermove = (event) => {
      if (
        (screen !== "menu" && screen !== "settings") ||
        event.pointerType !== "mouse"
      )
        return;
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
        "nav button",
      );
      if (button && button !== document.activeElement)
        button.focus({ preventScroll: true });
    };
    shell.onclick = (e) => {
      const button = (e.target as HTMLElement).closest<HTMLButtonElement>(
        "button:enabled",
      );
      const action = button?.dataset.action;
      if (screen === "introWorkshop") {
        const field = grounds.find((g) => g.id === action);
        if (field) {
          introField = field.id;
          draw("introTime");
          return;
        }
      }
      if (screen === "introTime") {
        const time = introTimes.find((t) => t === action);
        if (time) {
          leave({ kind: "matchIntro", venue: introField, time });
          return;
        }
      }
      switch (button?.dataset.action) {
        case "career":
          leave("career");
          break;
        case "kick":
          leave("match");
          break;
        case "practice":
          leave("practice");
          break;
        case "menuPhotoWorkshop":
          if (debugMenuEnabled) draw("menuPhotoWorkshop");
          break;
        case "loadingWorkshop":
          if (debugMenuEnabled) draw("loadingWorkshop");
          break;
        case "debug":
          draw("debug");
          break;
        case "penalties":
          leave("penalties");
          break;
        case "spriteViewer":
          leave("spriteViewer");
          break;
        case "introWorkshop":
          draw("introWorkshop");
          break;
        case "weatherLab":
          leave("weatherLab");
          break;
        case "proCameraMatch":
          leave("proCameraMatch");
          break;
        case "curveLab":
          leave("curveLab");
          break;
        case "stadiumTest":
          leave("stadiumTest");
          break;
        case "gulchTest":
          leave("gulchTest");
          break;
        case "burnLab":
          leave("burnLab");
          break;
        case "celebrations":
          leave("celebrations");
          break;
        case "settings":
          draw("settings");
          break;
        case "controls": {
          if (controlsDialog) break;
          const dialog = document.createElement("dialog");
          controlsDialog = dialog;
          dialog.className = "menu-controls-modal";
          dialog.setAttribute("aria-label", "Controller controls");
          dialog.innerHTML = `<div class="shooting-controls"><p>LS · Move &nbsp; LB · Change Player &nbsp; RT · Sprint</p><p>A · Pass &nbsp; B · Shoot &nbsp; X · Cross &nbsp; Y · Through Ball</p><p>Right stick · Select teammate &nbsp; Menu · Pause</p></div><p class="shooting-controls">ARCADE · Tap A to pass, X to cross/lob, Y for a through ball, or B to shoot. Power is automatic. RB + B adds shot curve. Tap B before contact to queue a finish.<br>CLASSIC · Keep the original delivery controls and manual charging. Hold B and sweep the stick for shot curve, then release.<br>Choose your preference on Side Select with Y. Street currently requires Classic controls.<br>CAMERA · Press Y in the pause menu to change your view. Your choice is remembered.</p><div class="menu-legend controller-legend" aria-label="Controls navigation"><button data-action="close-controls">${padBadge("B")} Back</button></div>`;
          dialog.addEventListener("cancel", (event) => {
            event.preventDefault();
            goBack();
          });
          shell.append(dialog);
          dialog.showModal();
          dialog.querySelector<HTMLButtonElement>("button")!.focus();
          break;
        }
        case "close-controls":
          goBack();
          break;
        case "challengePreview":
          draw("challengePreview");
          break;
        case "achievements":
          draw("achievements");
          break;
        case "changeLog":
          changeLogOrigin = screen === "menu" ? "menu" : "settings";
          draw("changeLog");
          break;
        case "music":
        case "sound": {
          const isMusic = button.dataset.action === "music";
          if (isMusic) music.toggleMusic();
          else music.toggleSound();
          audio.menu("nav");
          const on = isMusic ? music.musicEnabled : music.soundEnabled;
          button.setAttribute("aria-pressed", String(on));
          button.querySelector(".menu-toggle-state")!.textContent = on
            ? "On"
            : "Off";
          break;
        }
        case "developer-mode": {
          if (!debugMenuEnabled) break;
          const on = !isLocalChallengePreview();
          localStorage.setItem(developerModeKey, on ? "on" : "off");
          button.setAttribute("aria-pressed", String(on));
          button.querySelector(".menu-toggle-state")!.textContent = on
            ? "On"
            : "Off";
          audio.menu("nav");
          break;
        }
        case "challenge-sort":
          challengeCarousel?.cycleSort();
          break;
        case "challenge-filter":
          challengeCarousel?.cycleFilter();
          break;
        case "challenge-prev":
          challengeCarousel?.step(-3);
          break;
        case "challenge-next":
          challengeCarousel?.step(3);
          break;
        case "back":
          goBack();
          break;
      }
    };
    function goBack() {
      if (screen === "settings" && renderSettings?.dismiss()) return;
      if (controlsDialog) {
        controlsDialog.close();
        controlsDialog.remove();
        controlsDialog = null;
        shell
          .querySelector<HTMLButtonElement>('[data-action="controls"]')
          ?.focus();
        return;
      }
      if (screen === "challengePreview") draw("debug", "challengePreview");
      else if (screen === "achievements") draw("menu", "achievements");
      else if (screen === "changeLog") draw(changeLogOrigin, "changeLog");
      else if (screen === "introTime") draw("introWorkshop", introField);
      else if (screen === "introWorkshop") draw("debug", "introWorkshop");
      else draw("menu", screen);
    }
    function stepUpdate(step: number) {
      const count = Math.min(
        10,
        (() => {
          const t = document.createElement("template");
          t.innerHTML = changeLog;
          return t.content.querySelectorAll(".menu-release-notes section li")
            .length;
        })(),
      );
      if (!count) return;
      updateIndex = (updateIndex + step + count) % count;
      finishUpdateSlide();
      const tile = shell.querySelector<HTMLElement>(".home-updates");
      if (!tile) return;
      const template = document.createElement("template");
      template.innerHTML = latestUpdateMarkup(updateIndex);
      const story = tile.querySelector<HTMLElement>(".home-update-story")!;
      const old = story.querySelector<HTMLElement>(".home-update-slide")!;
      const incoming = template.content.querySelector<HTMLElement>(".home-update-slide")!;
      tile.querySelector(".home-pips")!.replaceChildren(...Array.from(template.content.querySelector(".home-pips")!.childNodes));
      story.replaceChildren(incoming);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        old.setAttribute("aria-hidden", "true");
        old.inert = true;
        old.style.cssText = "position:absolute;inset:0;pointer-events:none";
        story.append(old);
        const options: KeyframeAnimationOptions = {duration:240,easing:"cubic-bezier(.22,.61,.36,1)"};
        const leaving = old.animate([{transform:"translateX(0)",opacity:1},{transform:`translateX(${-step * 100}%)`,opacity:0}],options);
        const entering = incoming.animate([{transform:`translateX(${step * 100}%)`,opacity:0},{transform:"translateX(0)",opacity:1}],options);
        finishUpdateSlide = () => { leaving.onfinish = null; leaving.cancel(); entering.cancel(); old.remove(); finishUpdateSlide = () => {}; };
        leaving.onfinish = () => finishUpdateSlide();
      }
      audio.menu("nav");
    }
    function moveHome(dir: string) {
      const buttons = Array.from(
        shell.querySelectorAll<HTMLButtonElement>("button:enabled"),
      );
      const current = document.activeElement as HTMLElement;
      if (!current || !buttons.includes(current as HTMLButtonElement)) {
        buttons[0]?.focus();
        return;
      }
      const box = current.getBoundingClientRect();
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      const candidates = buttons
        .filter((b) => b !== current)
        .map((button) => {
          const r = button.getBoundingClientRect();
          const dx = r.x + r.width / 2 - x,
            dy = r.y + r.height / 2 - y;
          const forward =
            dir === "l" ? -dx : dir === "r" ? dx : dir === "u" ? -dy : dy;
          return {
            button,
            forward,
            score: forward + Math.abs(dir === "l" || dir === "r" ? dy : dx) * 3,
          };
        })
        .filter((c) => c.forward > 8)
        .sort((a, b) => a.score - b.score);
      if (candidates[0]) {
        candidates[0].button.focus();
        audio.menu("nav");
      }
    }
    function move(step: number) {
      if (controlsDialog) return;
      if (screen === "changeLog" || screen === "achievements") {
        root.scrollBy(0, step * root.clientHeight * 0.75);
        return;
      }
      const choices = Array.from(
        shell.querySelectorAll<HTMLButtonElement>("button:enabled"),
      ).filter(
        (button) =>
          button.getClientRects().length > 0 && !button.closest("[inert]"),
      );
      if (!choices.length) return;
      const index = choices.indexOf(
        document.activeElement as HTMLButtonElement,
      );
      const target = choices[(index + step + choices.length) % choices.length];
      if (target !== document.activeElement) {
        target.focus();
        audio.menu("nav");
      }
    }
    root.onkeydown = (e) => {
      if (screen === "menu" && e.key.startsWith("Arrow")) {
        e.preventDefault();
        moveHome(
          (
            {
              ArrowLeft: "l",
              ArrowRight: "r",
              ArrowUp: "u",
              ArrowDown: "d",
            } as Record<string, string>
          )[e.key],
        );
        return;
      }
      if (screen === "menu" && ["PageUp", "PageDown"].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) stepUpdate(e.key === "PageUp" ? -1 : 1);
        return;
      }
      if (
        screen === "settings" &&
        !controlsDialog &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight")
      ) {
        e.preventDefault();
        renderSettings?.adjust(e.key === "ArrowLeft" ? -1 : 1);
        return;
      }
      // Let the local category dropdown handle its native keyboard navigation.
      if (
        e.target instanceof HTMLSelectElement &&
        e.target.matches("[data-challenge-category-filter]")
      )
        return;
      if (screen === "loadingWorkshop" || screen === "menuPhotoWorkshop")
        return;
      if (
        screen === "achievements" &&
        ["x", "y"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        if (!e.repeat) {
          if (e.key.toLowerCase() === "x") challengeCarousel?.cycleFilter();
          else challengeCarousel?.cycleSort();
        }
        return;
      }
      if (
        screen === "achievements" &&
        ["ArrowLeft", "ArrowRight", "PageUp", "PageDown"].includes(e.key)
      ) {
        e.preventDefault();
        challengeCarousel?.step(
          e.key === "ArrowLeft" || e.key === "PageUp" ? -1 : 1,
        );
        return;
      }
      if (screen === "loading") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!e.repeat && loadingComplete)
            shell
              .querySelector<HTMLButtonElement>(".menu-loading-continue")
              ?.click();
        }
        return;
      }
      if (e.repeat && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        return;
      }
      if (
        screen === "challengePreview" &&
        e.target instanceof HTMLSelectElement &&
        e.key !== "Escape"
      )
        return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        move(e.key === "ArrowUp" ? -1 : 1);
      }
      if (
        e.key === "Escape" &&
        (screen === "settings" ||
          screen === "debug" ||
          screen === "introWorkshop" ||
          screen === "introTime" ||
          screen === "challengePreview" ||
          screen === "changeLog" ||
          screen === "achievements")
      ) {
        e.preventDefault();
        goBack();
      }
    };
    draw("loading");
    const enterMenu = () => {
      if (!root.isConnected || screen !== "loading") return;
      loadingComplete = false;
      music.start();
      if (typeof initialMenu === "object") draw("introTime", initialMenu.time);
      else draw(initialMenu);
    };
    if (requireStartupInput) {
      const minimum = new Promise<void>((resolve) =>
        setTimeout(
          resolve,
          Math.max(0, loadingMinimumMs - (performance.now() - openedAt)),
        ),
      );
      void Promise.all([backdropReady, minimum]).then(() => {
        if (!root.isConnected || screen !== "loading") return;
        loadingComplete = true;
        loadingAHeld = !!menuPad()?.buttons[0]?.pressed;
        // Keep playback inside the initial Continue gesture.
        loadingReady(shell, enterMenu);
      });
    } else {
      const timeout = setTimeout(
        enterMenu,
        Math.max(0, 2500 - (performance.now() - openedAt)),
      );
      void backdropReady.then(() => {
        clearTimeout(timeout);
        enterMenu();
      });
    }
    const confirm = (pad?: Gamepad) =>
      !!(pad?.buttons[0]?.pressed || pad?.buttons[9]?.pressed);
    const initial = menuPad();
    let held = confirm(initial),
      backHeld = !!initial?.buttons[1]?.pressed,
      direction = "",
      leftBumperHeld = !!initial?.buttons[4]?.pressed,
      rightBumperHeld = !!initial?.buttons[5]?.pressed,
      filterHeld = !!initial?.buttons[2]?.pressed,
      sortHeld = !!initial?.buttons[3]?.pressed;
    function poll() {
      if (screen === "loadingWorkshop" || screen === "menuPhotoWorkshop") {
        frame = requestAnimationFrame(poll);
        return;
      }
      const pad = menuPad(),
        dir = pad ? menuDirection(pad) : "";
      if (screen === "loading") {
        const a = !!pad?.buttons[0]?.pressed;
        if (loadingComplete && a && !loadingAHeld)
          shell
            .querySelector<HTMLButtonElement>(".menu-loading-continue")
            ?.click();
        loadingAHeld = a;
        // Consume Continue so holding A cannot also select Kick Off.
        held = confirm(pad);
        backHeld = !!pad?.buttons[1]?.pressed;
        direction = dir;
        frame = requestAnimationFrame(poll);
        return;
      }
      if (controllerStatus && controllerStatus.textContent !== padStatus)
        controllerStatus.textContent = padStatus;
      if (screen === "changeLog") {
        const now = performance.now();
        const dt = scrollTime
          ? Math.min((now - scrollTime) / 1000, 0.05)
          : 1 / 60;
        scrollTime = now;
        const axis = pad?.axes[3] ?? 0;
        const amount = Math.max(0, (Math.abs(axis) - 0.18) / 0.82);
        const target =
          Math.sign(axis) * amount ** 1.5 * root.clientHeight * 1.2;
        scrollVelocity += (target - scrollVelocity) * (1 - Math.exp(-18 * dt));
        if (Math.abs(scrollVelocity) > 0.5)
          root.scrollTop += scrollVelocity * dt;
        changeLogCursor?.update(pad, now);
      }
      if (screen === "menu") {
        changeLogCursor?.update(pad, performance.now());
        const step = updateStick(pad?.axes[2] ?? 0, performance.now());
        if (step) stepUpdate(step);
      }
      if (
        screen !== "menu" &&
        screen !== "changeLog" &&
        screen !== "settings" &&
        dir !== direction &&
        (dir === "u" || dir === "d")
      )
        move(dir === "u" ? -1 : 1);
      const leftBumper = !!pad?.buttons[4]?.pressed,
        rightBumper = !!pad?.buttons[5]?.pressed;
      const filterDown = !!pad?.buttons[2]?.pressed;
      const sortDown = !!pad?.buttons[3]?.pressed;
      if (screen === "achievements") {
        if (filterDown && !filterHeld) challengeCarousel?.cycleFilter();
        if (sortDown && !sortHeld) challengeCarousel?.cycleSort();
        if (leftBumper && !leftBumperHeld) challengeCarousel?.step(-3);
        else if (rightBumper && !rightBumperHeld) challengeCarousel?.step(3);
        else if (dir !== direction && dir === "l") challengeCarousel?.step(-1);
        else if (dir !== direction && dir === "r") challengeCarousel?.step(1);
      }
      if (screen === "settings" && controlsDialog)
        changeLogCursor?.update(pad, performance.now(), controlsDialog);
      if (screen === "settings" && !controlsDialog) {
        if (!renderSettings?.controller(pad, performance.now()))
          changeLogCursor?.update(
            pad,
            performance.now(),
            renderSettings?.surface(),
          );
        if (leftBumper && !leftBumperHeld) renderSettings?.step(-1);
        else if (rightBumper && !rightBumperHeld) renderSettings?.step(1);
        if (filterDown !== filterHeld) renderSettings?.compare(filterDown);
      }
      filterHeld = filterDown;
      sortHeld = sortDown;
      leftBumperHeld = leftBumper;
      rightBumperHeld = rightBumper;
      direction = dir;
      const down = confirm(pad),
        back = !!pad?.buttons[1]?.pressed;
      if (
        back &&
        !backHeld &&
        (screen === "settings" ||
          screen === "debug" ||
          screen === "introWorkshop" ||
          screen === "introTime" ||
          screen === "challengePreview" ||
          screen === "changeLog" ||
          screen === "achievements")
      )
        goBack();
      else if (down && !held) {
        if (screen === "settings" && renderSettings?.finishVolume()) {
        } else if (screen === "menu" || screen === "changeLog" || screen === "settings")
          changeLogCursor?.click();
        else shell.querySelector<HTMLButtonElement>("button:focus")?.click();
      }
      held = down;
      backHeld = back;
      if (root.isConnected) frame = requestAnimationFrame(poll);
    }
    frame = requestAnimationFrame(poll);
  });
}
