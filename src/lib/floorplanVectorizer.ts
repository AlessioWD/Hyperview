/**
 * Converts an uploaded JPG/PNG floorplan image into a clean 2D CAD Blueprint
 * (architectural wall lines in Hyperview Navy #1F3864 on a crisp white canvas)
 * using client-side HTML5 Canvas image processing (grayscale + edge/wall threshold).
 */
export function vectorizeFloorplanToBlueprint(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetW = 740;
        const targetH = 540;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        // White CAD background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);

        // Fit image preserving aspect ratio
        const scale = Math.min((targetW - 24) / img.width, (targetH - 24) / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const offsetX = (targetW - drawW) / 2;
        const offsetY = (targetH - drawH) / 2;
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        const imageData = ctx.getImageData(0, 0, targetW, targetH);
        const src = imageData.data;

        // Convert to grayscale luminance array
        const gray = new Uint8ClampedArray(targetW * targetH);
        for (let i = 0; i < targetW * targetH; i++) {
          const r = src[i * 4];
          const g = src[i * 4 + 1];
          const b = src[i * 4 + 2];
          gray[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        }

        // Sobel edge + dark-wall threshold to produce crisp 2D CAD lines
        const out = ctx.createImageData(targetW, targetH);
        const dst = out.data;
        for (let y = 0; y < targetH; y++) {
          for (let x = 0; x < targetW; x++) {
            const idx = y * targetW + x;
            const p = idx * 4;

            let isWall = false;
            if (x > 0 && x < targetW - 1 && y > 0 && y < targetH - 1) {
              const lum = gray[idx];
              const gx =
                -gray[idx - targetW - 1] + gray[idx - targetW + 1] -
                2 * gray[idx - 1] + 2 * gray[idx + 1] -
                gray[idx + targetW - 1] + gray[idx + targetW + 1];
              const gy =
                -gray[idx - targetW - 1] - 2 * gray[idx - targetW] - gray[idx - targetW + 1] +
                gray[idx + targetW - 1] + 2 * gray[idx + targetW] + gray[idx + targetW + 1];
              const mag = Math.sqrt(gx * gx + gy * gy);
              // Dark structural walls or strong line edges become navy blueprint lines
              isWall = lum < 115 || mag > 105;
            }

            if (isWall) {
              // Hyperview Navy #1F3864
              dst[p] = 31;
              dst[p + 1] = 56;
              dst[p + 2] = 100;
              dst[p + 3] = 255;
            } else {
              // Subtle blueprint white background
              dst[p] = 248;
              dst[p + 1] = 250;
              dst[p + 2] = 252;
              dst[p + 3] = 255;
            }
          }
        }

        ctx.putImageData(out, 0, 0);

        // Draw crisp CAD border frame
        ctx.strokeStyle = '#1F3864';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, targetW - 8, targetH - 8);

        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
