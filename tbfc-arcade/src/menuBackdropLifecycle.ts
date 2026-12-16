/** Own the background match and recover a stalled renderer without reloading the app. */
export function mountMenuBroadcast() {
  let feed: HTMLIFrameElement | undefined;
  let finishReady = () => {};
  const ready = new Promise<void>((resolve) => { finishReady = resolve; });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let disposed = false, retries = 0, lastProgress = Date.now();
  let lastHeartbeat = "";
  function failBackdrop() {
    // Decoration must never keep the actual menu behind an endless loading screen.
    observer.disconnect();
    feed?.remove();
    feed = undefined;
    retries = 2;
    finishReady();
  }
  const observer = new MutationObserver(() => {
    if (feed?.dataset.broadcastError) failBackdrop();
    else if (feed?.classList.contains("feed-live")) finishReady();
  });
  function start() {
    if (disposed || motion.matches) return;
    observer.disconnect();
    feed?.remove();
    feed = document.createElement("iframe");
    const url = new URL(location.href);
    url.searchParams.set("broadcast", "1");
    feed.src = url.href;
    feed.className = "menu-broadcast";
    feed.title = "Background match";
    feed.inert = true;
    feed.tabIndex = -1;
    feed.setAttribute("aria-hidden", "true");
    lastProgress = Date.now();
    lastHeartbeat = "";
    observer.observe(feed, { attributes: true, attributeFilter: ["class", "data-broadcast-error"] });
    document.body.append(feed);
  }
  function check() {
    if (disposed) return;
    // Background tabs can suspend animation and timers; give them a fresh grace period.
    if (document.hidden || motion.matches) { lastProgress = Date.now(); return; }
    if (!feed) { if (retries < 2) start(); return; }
    const heartbeat = feed.dataset.broadcastFrame ?? "";
    if (heartbeat && heartbeat !== lastHeartbeat) {
      lastHeartbeat = heartbeat;
      lastProgress = Date.now();
    }
    // Allow slow asset loading before considering a renderer restart.
    const grace = feed.classList.contains("feed-live") ? 30000 : 90000;
    if (Date.now() - lastProgress > grace && retries >= 2) { failBackdrop(); return; }
    if (Date.now() - lastProgress > grace && retries < 2) {
      finishReady();
      retries++;
      console.warn("Background match stopped responding; restarting", retries);
      start();
    }
  }
  function visibility() { lastProgress = Date.now(); check(); }
  function motionChanged() {
    if (motion.matches) {
      observer.disconnect(); feed?.remove(); feed = undefined; finishReady();
    } else { retries = 0; start(); }
  }
  if (motion.matches) finishReady(); else start();
  const watchdog = window.setInterval(check, 2000);
  document.addEventListener("visibilitychange", visibility);
  motion.addEventListener("change", motionChanged);
  const remove = () => {
    disposed = true;
    observer.disconnect();
    clearInterval(watchdog);
    document.removeEventListener("visibilitychange", visibility);
    motion.removeEventListener("change", motionChanged);
    feed?.remove();
    finishReady();
  };
  return Object.assign(remove, { ready });
}
