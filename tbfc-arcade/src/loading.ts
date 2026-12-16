import { loadingTipMarkup } from './loadingTipMarkup';
import markup from "./loading.html?raw";
import catalog from "./spriteCatalogData.json";
import initialContent from "./loadingScreenData.json";
import {
  chooseLoadingContent,
  loadingImageUrl,
  type LoadingContent,
  type LoadingImage,
  type LoadingTip,
} from "./loadingContent";
import css from "./loading.css?inline";
import arcadeLogo from "../../src/img/arcade-logo.png?url";
import runnerSizes from "./loadingRunnerSizes.json";
import {reveal} from './screenUI';
import {recentLoadingTips,rememberLoadingTip} from './loadingTipHistory';

let content = initialContent as LoadingContent;
export const setLoadingContent = (next: LoadingContent) => {
  content = next;
};
export const getLoadingContent = () => structuredClone(content);

const sheets = import.meta.glob<string>("./art/*-run.png", {
  eager: true,
  query: "?url",
  import: "default",
});
const burners = catalog.teams.find(
  (team) => team.name === "Turf Burners FC",
)!.players;
const runners = burners.flatMap((player) => {
  const file = player.animations.Run?.file;
  const dimensions =
    file && catalog.dimensions[file as keyof typeof catalog.dimensions];
  const url = file && sheets[`./art/${file}`];
  return url && dimensions && dimensions.rows === 8
    ? [
        {
          name: player.name,
          url,
          ...dimensions,
          fit: runnerSizes[file as keyof typeof runnerSizes],
        },
      ]
    : [];
});
const loadingTemplate = document.createElement("template");
loadingTemplate.innerHTML = markup;

export async function loadingReady(host: HTMLElement, onContinue: () => void) {
  const previous = host.querySelector<HTMLElement>(".menu-loading");
  if (!previous) return;
  const ready = document.createElement("section");
  ready.className = "menu-loading menu-loading-ready";
  ready.setAttribute("aria-label", "Ready to play");
  const center = document.createElement("div");
  center.className = "menu-loading-ready-center";
  const logo = document.createElement("img");
  logo.className = "menu-loading-ready-logo";
  logo.src = arcadeLogo;
  logo.alt = "Turf Burners ARCADE";
  const legend = document.createElement("div");
  legend.className = "controller-legend";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "menu-loading-continue";
  button.disabled = true;
  button.textContent = "Press any button to continue";
  let continued = false;
  button.onclick = event => {
    event.stopPropagation();
    if (continued || button.disabled) return;
    continued = true;
    onContinue();
  };
  ready.onpointerdown = event => {
    if (button.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    button.click();
  };
  legend.append(button);
  center.append(logo, legend);
  ready.append(center);
  await logo.decode().catch(() => {});
  if (!host.isConnected) return;
  previous.inert = true;
  host.append(ready);
  host.closest<HTMLElement>("#main-menu")?.setAttribute("data-loading-ready", "true");
  // Dissolve the still loading screen away to expose the already-running match.
  // The logo and prompt remain above both layers.
  const transition = reveal(previous, ":scope > .unused", 1000, "reverse");
  await transition?.finished.catch(() => {});
  if (!ready.isConnected) return;
  previous.remove();
  button.disabled = false;
  button.focus({preventScroll: true});
}

export function loadingScreen(
  options: {
    content?: LoadingContent;
    image?: LoadingImage;
    tip?: LoadingTip;
    preview?: boolean;
  } = {},
) {
  const view = loadingTemplate.content.cloneNode(true) as DocumentFragment;
  const style = document.createElement("style");
  style.textContent = css;
  view.prepend(style);
  view.querySelector<HTMLImageElement>(".menu-loading-logo")!.src = arcadeLogo;
  const chosen = chooseLoadingContent(options.content ?? content,Math.random,options.preview?[]:recentLoadingTips());
  const image = options.image ?? chosen.image,
    tip = options.tip ?? chosen.tip;
  if(tip&&!options.preview)rememberLoadingTip(tip.id);
  const photo = view.querySelector<HTMLImageElement>(".menu-loading-photo")!;
  if (image) {
    photo.src = loadingImageUrl(image.file);
    photo.onerror = () => photo.remove();
  } else photo.remove();
  view.querySelector(".menu-loading-tip p")!.innerHTML =
    loadingTipMarkup(tip?.text ?? "Get ready for kick-off.");
  const runner = runners[Math.floor(Math.random() * runners.length)];
  const holder = view.querySelector<HTMLElement>(".menu-loading-runner")!;
  const sprite = document.createElement("div");
  sprite.className = "menu-loading-runner-sheet";
  holder.append(sprite);
  // Direction rows run clockwise from South; row 1 is South East.
  holder.dataset.player = runner.name;
  const fit = runner.fit ?? { scale: 1, x: 0, y: 0 };
  sprite.style.transform = `translate(${fit.x}%,${fit.y}%) scale(${fit.scale})`;
  sprite.style.backgroundImage = `url("${runner.url}")`;
  sprite.style.setProperty("--run-columns", String(runner.columns));
  sprite.style.setProperty("--run-rows", String(runner.rows));
  sprite.style.setProperty("--run-duration", `${runner.columns * 0.1}s`);
  return view;
}

export const loadingMinimumMs = 1500;

/** Full-screen startup screen for transitions into and out of matches. */
export function loadingOverlay(label = "Loading Career") {
  const host = document.createElement("dialog");
  host.style.cssText = "position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#101a22;overflow:hidden";
  host.setAttribute("aria-label", label);
  host.dataset.loadingOverlay = "";
  host.append(loadingScreen());
  host.addEventListener("cancel", event => event.preventDefault());
  document.body.append(host);
  host.showModal();
  const openedAt = performance.now();
  return async () => {
    await new Promise(resolve => setTimeout(resolve, Math.max(0, loadingMinimumMs - (performance.now() - openedAt))));
    host.close();
    host.remove();
  };
}
