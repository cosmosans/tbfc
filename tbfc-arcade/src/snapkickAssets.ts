import { careerPool } from './opponentSquads';
import chris from './art/headshots/chris.png?url';
import { registerSnapkickAssets } from './snapkick.ts';

let ready: Promise<void> | undefined;
/** Snapshot bundled assets once before career play. Small, deduplicated PNGs keep
 * localStorage saves practical and survive future asset renames and deployments. */
export function prepareSnapkickAssets(): Promise<void> {
  if (ready) return ready;
  const thumbnail = (url: string, limit: number) => new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      try {
        const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Could not prepare snapkick artwork.');
        context.imageSmoothingEnabled = false;
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      } catch (error) { reject(error); }
    };
    image.onerror = () => reject(new Error('Could not load snapkick artwork. Please reopen Career Mode.'));
    image.src = url;
  });
  ready = Promise.all([
    Promise.all(careerPool.map(async club => [club.name, await thumbnail(club.crest, 120)] as const)),
    thumbnail(chris, 48),
  ]).then(([crests, portrait]) => registerSnapkickAssets({crests:Object.fromEntries(crests), portrait}))
    .catch(error => { ready = undefined; throw error; });
  return ready;
}
