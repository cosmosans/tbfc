import type { SnapkickPost } from "./snapkick.ts";
import { escapeMarkup as esc } from "./snapkickGraphic.ts";

const icons = {
  camera:
    '<rect x="3" y="6" width="18" height="15" rx="5"/><path d="m8 6 2-3h4l2 3"/><circle cx="12" cy="13" r="4"/>',
  likes:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  reposts: '<path d="m3 7 4-4 4 4M7 3v14h8m6 0-4 4-4-4m4 4V7H9"/>',
  comments: '<path d="M21 11a9 9 0 0 1-9 9H3l2-5a9 9 0 1 1 16-4Z"/>',
  views:
    '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
};
const icon = (name: keyof typeof icons) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
export function snapkickPost(
  post: SnapkickPost,
  assets: Record<string, string> = {},
): string {
  const asset = (key: string) =>
    /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(
      assets[key] ?? "",
    )
      ? assets[key]
      : "";
  const graphic = post.svg.replace(
    /snapkick-asset:([a-z0-9-]+)/g,
    (_, key: string) => asset(key),
  );
  const portrait = asset(post.portrait);
  return `<article class="sk-post" data-snapkick-id="${esc(post.id)}" aria-label="Chris’s snapkick match report"><header class="sk-header">${portrait ? `<img class="sk-avatar" src="${portrait}" alt="Chris">` : ""}<div class="sk-author"><strong>${esc(post.author)}</strong><span>${esc(post.handle)}</span></div><span class="sk-brand">${icon("camera")}<b>snapkick</b></span></header><div class="sk-publication">Shared a post · <time datetime="${esc(post.publishedAt)}">${esc(post.date)}</time></div><p class="sk-caption">${esc(post.caption)}</p><div class="sk-graphic">${graphic}</div>${post.hashtags.length ? `<p class="sk-tags">${post.hashtags.map(esc).join(" ")}</p>` : ""}<footer class="sk-engagement" aria-label="Fictional snapkick engagement">${(Object.keys(post.engagement) as (keyof typeof post.engagement)[]).map((key) => `<span aria-label="${post.engagement[key]} ${key}">${icon(key)}<span>${post.engagement[key]}</span></span>`).join("")}</footer></article>`;
}
