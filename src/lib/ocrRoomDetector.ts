import { Room } from '../types/hyperview';

const ROOM_KEYWORDS = [
  'kamar', 'tidur', 'mandi', 'wc', 'toilet', 'dapur', 'tamu', 'makan',
  'keluarga', 'teras', 'garasi', 'kolam', 'gudang', 'ruang', 'lab',
  'kelas', 'server', 'kantor', 'koridor', 'lobi', 'balkon', 'utama',
];

function preprocessImageForOcr(img: HTMLImageElement): { dataUrl: string; scale: number; origW: number; origH: number } {
  const origW = img.naturalWidth || img.width || 370;
  const origH = img.naturalHeight || img.height || 270;
  const scale = origW < 1600 ? 2 : 1;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(origW * scale);
  canvas.height = Math.round(origH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: img.src, scale: 1, origW, origH };

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  // Grayscale + Contrast Boost for sharper OCR on architectural plans
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  const contrast = 1.45;
  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const boosted = Math.max(0, Math.min(255, Math.round((gray - 128) * contrast + 128)));
    d[i] = boosted;
    d[i + 1] = boosted;
    d[i + 2] = boosted;
  }
  ctx.putImageData(imgData, 0, 0);

  return { dataUrl: canvas.toDataURL('image/png'), scale, origW, origH };
}

function cleanLabelText(raw: string): string {
  return raw
    // remove dimensions like (2.00 x 1.50 m), 3.00m, 10 m2
    .replace(/\(?\s*\d+([.,]\d+)?\s*[x×]\s*\d+([.,]\d+)?\s*(m|cm|mm|m2|m²)?\s*\)?/gi, ' ')
    .replace(/\b\d+([.,]\d+)?\s*(m|cm|mm|m2|m²)\b/gi, ' ')
    .replace(/[^a-zA-Z\s&/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLinesFromTesseract(data: any): Array<{ text: string; bbox: any; confidence: number }> {
  const out: Array<{ text: string; bbox: any; confidence: number }> = [];
  if (Array.isArray(data?.lines)) {
    for (const l of data.lines) {
      if (l?.text && l?.bbox) out.push({ text: l.text, bbox: l.bbox, confidence: l.confidence ?? 50 });
    }
  }
  if (out.length === 0 && Array.isArray(data?.blocks)) {
    for (const b of data.blocks) {
      for (const p of b?.paragraphs ?? []) {
        for (const l of p?.lines ?? []) {
          if (l?.text && l?.bbox) out.push({ text: l.text, bbox: l.bbox, confidence: l.confidence ?? 50 });
        }
      }
    }
  }
  if (out.length === 0 && Array.isArray(data?.words)) {
    for (const w of data.words) {
      if (w?.text && w?.bbox) out.push({ text: w.text, bbox: w.bbox, confidence: w.confidence ?? 50 });
    }
  }
  return out;
}

/**
 * Zero-cost client-side OCR room detector powered by tesseract.js.
 * Uses 2x upscale, grayscale contrast boost, and PSM.SPARSE_TEXT (11).
 */
export async function detectRoomsWithOcr(
  imageUrl: string,
  floorId: string,
  onProgress?: (pct: number, status: string) => void
): Promise<Room[]> {
  onProgress?.(5, 'Memuat engine OCR...');
  const { createWorker, PSM } = await import('tesseract.js');

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    if (!imageUrl.startsWith('data:')) el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Gagal memuat gambar denah untuk OCR.'));
    el.src = imageUrl;
  });

  const { dataUrl, scale, origW, origH } = preprocessImageForOcr(img);

  let worker;
  try {
    worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          onProgress?.(Math.round(20 + (m.progress || 0) * 75), `Membaca label ruangan... ${Math.round((m.progress || 0) * 100)}%`);
        }
      },
    });
  } catch (err) {
    console.error('[OCR] Worker init failed:', err);
    throw new Error('Gagal menginisialisasi worker Tesseract OCR.');
  }

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SPARSE_TEXT,
    });
    const result = await worker.recognize(dataUrl, {}, { blocks: true, text: true });
    console.log('[OCR] Raw text:', result.data.text);

    const lines = extractLinesFromTesseract(result.data);
    const svgScaleX = 370 / origW;
    const svgScaleY = 270 / origH;

    const candidates: Array<{ name: string; cx: number; cy: number; priority: number }> = [];
    for (const line of lines) {
      if (line.confidence < 25) continue;
      const cleaned = cleanLabelText(line.text);
      if (cleaned.length < 3) continue;

      const lower = cleaned.toLowerCase();
      const hasKeyword = ROOM_KEYWORDS.some((kw) => lower.includes(kw));
      const x0 = line.bbox.x0 / scale;
      const x1 = line.bbox.x1 / scale;
      const y0 = line.bbox.y0 / scale;
      const y1 = line.bbox.y1 / scale;
      const cx = ((x0 + x1) / 2) * svgScaleX;
      const cy = ((y0 + y1) / 2) * svgScaleY;

      candidates.push({
        name: cleaned.slice(0, 26),
        cx,
        cy,
        priority: hasKeyword ? 1 : 0,
      });
    }

    // Prefer keyword matches first, deduplicate nearby labels
    candidates.sort((a, b) => b.priority - a.priority || Math.floor(a.cy / 24) - Math.floor(b.cy / 24) || a.cx - b.cx);

    const unique: typeof candidates = [];
    for (const c of candidates) {
      const tooClose = unique.some((u) => Math.hypot(u.cx - c.cx, u.cy - c.cy) < 22);
      if (!tooClose) unique.push(c);
    }

    unique.sort((a, b) => Math.floor(a.cy / 24) - Math.floor(b.cy / 24) || a.cx - b.cx);

    const rooms: Room[] = unique.slice(0, 20).map((c, idx) => {
      const w = Math.max(54, Math.min(92, c.name.length * 4.8 + 20));
      const h = 44;
      return {
        id: `r-ocr-${Date.now()}-${idx}`,
        floorId,
        code: `R-${101 + idx}`,
        name: c.name,
        x: Math.max(4, Math.min(366 - Math.round(w), Math.round(c.cx - w / 2))),
        y: Math.max(4, Math.min(266 - h, Math.round(c.cy - h / 2))),
        width: Math.round(w),
        height: h,
      };
    });

    console.log('[OCR] Detected rooms:', rooms);
    onProgress?.(100, `Selesai! ${rooms.length} label ruangan terdeteksi.`);
    return rooms;
  } finally {
    await worker.terminate();
  }
}
