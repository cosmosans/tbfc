const crops = new Map<string, Promise<string>>();

/** Trim the first idle frame so transparent sheet padding cannot change player size. */
export function lineupPreviewSprite(url: string): Promise<string> {
  let crop = crops.get(url);
  if (!crop) {
    crop = (async () => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth / 8;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let left = canvas.width, top = canvas.height, right = -1, bottom = -1;
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
        if (pixels[(y * canvas.width + x) * 4 + 3] > 24) {
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
      }
      if (right < left) return url;
      const frame = document.createElement('canvas');
      frame.width = right - left + 1;
      frame.height = bottom - top + 1;
      frame.getContext('2d')!.drawImage(canvas, left, top, frame.width, frame.height, 0, 0, frame.width, frame.height);
      return frame.toDataURL();
    })();
    crops.set(url, crop);
  }
  return crop;
}
