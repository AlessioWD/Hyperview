import { Room } from '../types/hyperview';

/**
 * Zero-cost client-side OCR room detector powered by tesseract.js.
 * Reads text labels from the uploaded floorplan image and creates initial
 * editable room boxes centered on each detected room name.
 */
export async function detectRoomsWithOcr(
  imageUrl: string,
  floorId: string,
  onProgress?: (pct: number, status: string) => void
): Promise<Room[]> {
  onProgress?.(5, 'Memuat engine OCR tesseract.js...');
  const { createWorker } = await import('tesseract.js');

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageUrl;
  });

  const worker = await createWorker('eng+ind', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        onProgress?.(Math.round(20 + (m.progress || 0) * 75), `Membaca label ruangan... ${Math.round((m.progress || 0) * 100)}%`);
      }
    },
  });

  try {
    const result = await worker.recognize(imageUrl);
    const words = (result.data as any).lines ?? [];
    const scaleX = 370 / (img.naturalWidth || 370);
    const scaleY = 270 / (img.naturalHeight || 270);

    const ignoreRe = /^[\d.,x×+\-\/\s]+(m|cm|mm|m2)?$/i;
    const candidates: Array<{ name: string; cx: number; cy: number }> = [];

    for (const line of words) {
      const text = String(line.text || '')
        .replace(/[^a-zA-Z0-9\s&/-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (text.length < 3) continue;
      if (ignoreRe.test(text)) continue;
      const bbox = line.bbox;
      if (!bbox) continue;
      const cx = ((bbox.x0 + bbox.x1) / 2) * scaleX;
      const cy = ((bbox.y0 + bbox.y1) / 2) * scaleY;
      candidates.push({ name: text.slice(0, 24), cx, cy });
    }

    // Deduplicate nearby labels
    const unique: typeof candidates = [];
    for (const c of candidates) {
      const tooClose = unique.some((u) => Math.hypot(u.cx - c.cx, u.cy - c.cy) < 22);
      if (!tooClose) unique.push(c);
    }

    // Sort top-to-bottom, left-to-right
    unique.sort((a, b) => Math.floor(a.cy / 24) - Math.floor(b.cy / 24) || a.cx - b.cx);

    const rooms: Room[] = unique.slice(0, 20).map((c, idx) => {
      const w = 64;
      const h = 44;
      return {
        id: `r-ocr-${Date.now()}-${idx}`,
        floorId,
        code: `R-${101 + idx}`,
        name: c.name,
        x: Math.max(4, Math.min(366 - w, Math.round(c.cx - w / 2))),
        y: Math.max(4, Math.min(266 - h, Math.round(c.cy - h / 2))),
        width: w,
        height: h,
      };
    });

    onProgress?.(100, `Selesai! ${rooms.length} label ruangan terdeteksi.`);
    return rooms;
  } finally {
    await worker.terminate();
  }
}
