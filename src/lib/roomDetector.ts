import { Room } from '../types/hyperview';

function computeOtsuThreshold(gray: Uint8Array): number {
  const hist = new Uint32Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  const total = gray.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let maxVar = 0;
  let threshold = 140;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      threshold = t;
    }
  }
  return Math.max(80, Math.min(200, threshold));
}

/**
 * Universal client-side Computer Vision room detector.
 * Supports AutoCAD thin lines, scanned plans, blueprints, and AI-generated floorplans.
 */
export function detectRoomsFromImage(
  dataUrl: string,
  floorId: string,
  manualThreshold?: number
): Promise<Room[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const W = 370;
      const H = 270;
      const totalArea = W * H;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve([]);
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      const scale = Math.min(W / img.width, H / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offX = (W - drawW) / 2;
      const offY = (H - drawH) / 2;
      ctx.drawImage(img, offX, offY, drawW, drawH);

      const { data } = ctx.getImageData(0, 0, W, H);
      const gray = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) {
        gray[i] = Math.round(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]);
      }

      const threshold = manualThreshold ?? computeOtsuThreshold(gray);

      // Binary wall map (1 = dark wall, 0 = bright room)
      const wall = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) {
        wall[i] = gray[i] < threshold ? 1 : 0;
      }

      // Light 1px dilation to close small door gaps
      const closed = new Uint8Array(wall);
      for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
          if (wall[y * W + x] === 1) {
            closed[y * W + x - 1] = 1;
            closed[y * W + x + 1] = 1;
            closed[(y - 1) * W + x] = 1;
            closed[(y + 1) * W + x] = 1;
          }
        }
      }

      const visited = new Uint8Array(W * H);
      const rawBoxes: Array<{ x: number; y: number; width: number; height: number; area: number }> = [];
      const stack: number[] = [];

      for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
          const startIdx = y * W + x;
          if (closed[startIdx] === 1 || visited[startIdx] === 1) continue;

          let minX = x;
          let maxX = x;
          let minY = y;
          let maxY = y;
          let area = 0;
          let touchesBorder = false;

          stack.length = 0;
          stack.push(startIdx);
          visited[startIdx] = 1;

          while (stack.length > 0) {
            const idx = stack.pop()!;
            const cy = Math.floor(idx / W);
            const cx = idx - cy * W;
            area++;

            if (cx <= 1 || cy <= 1 || cx >= W - 2 || cy >= H - 2) {
              touchesBorder = true;
            }
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;

            const neighbors = [idx - 1, idx + 1, idx - W, idx + W];
            for (const n of neighbors) {
              if (n >= 0 && n < W * H && closed[n] === 0 && visited[n] === 0) {
                visited[n] = 1;
                stack.push(n);
              }
            }
          }

          const bw = maxX - minX + 1;
          const bh = maxY - minY + 1;
          const boxArea = bw * bh;

          // Filter: ignore exterior background, noise (<1.2% total), and outer envelope (>70% total)
          if (
            !touchesBorder &&
            area >= totalArea * 0.004 &&
            boxArea >= totalArea * 0.012 &&
            boxArea <= totalArea * 0.70 &&
            bw >= 18 &&
            bh >= 18
          ) {
            rawBoxes.push({ x: minX, y: minY, width: bw, height: bh, area: boxArea });
          }
        }
      }

      // Anti-nested filtering: drop any huge box that strictly contains 2+ smaller boxes
      const filtered = rawBoxes.filter((outer, idx) => {
        let containedCount = 0;
        for (let j = 0; j < rawBoxes.length; j++) {
          if (idx === j) continue;
          const inner = rawBoxes[j];
          if (
            inner.x >= outer.x &&
            inner.y >= outer.y &&
            inner.x + inner.width <= outer.x + outer.width &&
            inner.y + inner.height <= outer.y + outer.height
          ) {
            containedCount++;
          }
        }
        return containedCount < 2;
      });

      // Sort top-to-bottom, left-to-right
      filtered.sort((a, b) => {
        const rowA = Math.floor(a.y / 24);
        const rowB = Math.floor(b.y / 24);
        if (rowA !== rowB) return rowA - rowB;
        return a.x - b.x;
      });

      const rooms: Room[] = filtered.slice(0, 20).map((b, i) => ({
        id: `r-ai-${Date.now()}-${i}`,
        floorId,
        code: `R-${101 + i}`,
        name: `Ruangan ${i + 1}`,
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
      }));

      resolve(rooms);
    };
    img.onerror = () => resolve([]);
    img.src = dataUrl;
  });
}
