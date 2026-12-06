/** Mirror the already-rendered background, including its post-processing. */
export function mountRenderModePreview(shell: HTMLElement) {
  const video = shell.querySelector<HTMLVideoElement>('.display-match-preview')!;
  const frame = video.parentElement!;
  const placeholder = frame.querySelector<HTMLElement>('.display-preview-placeholder')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let stream: MediaStream | undefined;
  let source: HTMLCanvasElement | undefined;
  let disposed = false;
  function stop() {
    video.pause();
    video.srcObject = null;
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    source = undefined;
    frame.classList.remove('preview-ready');
  }
  let playPending = false;
  function play() {
    if (playPending || disposed) return;
    playPending = true;
    void video.play().catch(() => {
      if (!disposed) {
        frame.classList.remove('preview-ready');
        placeholder.textContent = 'CONNECTING TO MATCH…';
      }
    }).finally(() => { playPending = false; });
  }
  function connect() {
    if (disposed) return;
    if (motion.matches || document.hidden) {
      stop();
      placeholder.textContent = motion.matches ? 'LIVE PREVIEW PAUSED · REDUCED MOTION' : 'LIVE PREVIEW PAUSED';
      return;
    }
    const feed = document.querySelector<HTMLIFrameElement>('.menu-broadcast.feed-live');
    try {
      const canvas = feed?.contentDocument?.querySelector('canvas');
      if (!canvas || !canvas.width || !canvas.height) {
        stop();
        placeholder.textContent = 'LIVE PREVIEW UNAVAILABLE';
        return;
      }
      if (canvas === source && stream?.active) {
        if (video.paused) play();
        return;
      }
      stop();
      // captureStream receives each completed WebGL frame before its buffer clears.
      // It adds no scene render, second renderer, or audio track.
      stream = canvas.captureStream(30);
      source = canvas;
      video.muted = true;
      video.srcObject = stream;
      placeholder.textContent = 'CONNECTING TO MATCH…';
      play();
    } catch {
      stop();
      placeholder.textContent = 'LIVE PREVIEW UNAVAILABLE';
    }
  }
  const playing = () => frame.classList.add('preview-ready');
  video.addEventListener('playing', playing);
  motion.addEventListener('change', connect);
  document.addEventListener('visibilitychange', connect);
  // Also handles a late-loading/replaced background iframe.
  const poll = window.setInterval(connect, 1000);
  connect();
  return () => {
    disposed = true;
    clearInterval(poll);
    motion.removeEventListener('change', connect);
    document.removeEventListener('visibilitychange', connect);
    video.removeEventListener('playing', playing);
    stop();
  };
}
