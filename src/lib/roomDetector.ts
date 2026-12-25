import { Room } from '../types/hyperview';

/**
 * Client-side Computer Vision room detector using HTML5 Canvas ImageData.
 * 1. Grayscale + Binary Thresholding (separates dark walls from bright room interiors)
 * 2. Light morphological dilation on walls to close small door gaps
 * 3. Flood-fill Connected Component Labeling (ignores border-touching background)
 * 4. Noise filtering + bounding box extraction in SVG coordinate space (370 x 270)
 * 5. Top-to-bottom, left-to-right sorting with sequential R-101, R-102... naming
 */
export function detectRoomsFromImage(
  dataUrl: string,
  floorId: string,
  wallThreshold = 140
): Promise<Room[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const W = 370;
      const H = 270;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve([]);
        return;
      }

      // Draw image fitted cleanly inside exact 370x270 SVG coordinate space
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      const scale = Math.min(W / img.width, H / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offX = (W - drawW) / 2;
      const offY = (H - drawH) / 2;
      ctx.drawImage(img, offX, offY, drawW, drawH);

      const { data } = ctx.getImageData(0, 0, W, H);

      // Step 1: Binary wall map (1 = wall/dark, 0 = room/bright)
      const wall = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const lum = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
        wall[i] = lum < wallThreshold ? 1 : 0;
      }

      // Step 2: Light 1px dilation on walls to close small door gaps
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

      // Step 3: Flood-fill connected components on bright interior pixels
      const visited = new Uint8Array(W * H);
      const boxes: Array<{ x: number; y: number; width: number; height: number; area: number }> = [];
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
          // Filter out exterior background and tiny text/symbol noise
          if (!touchesBorder && area >= 220 && bw >= 18 && bh >= 18 && bw < W - 10 && bh < H - 10) {
            boxes.push({ x: minX, y: minY, width: bw, height: bh, area });
          }
        }
      }

      // Sort top-to-bottom, left-to-right (row bucketed by 24px)
      boxes.sort((a, b) => {
        const rowA = Math.floor(a.y / 24);
        const rowB = Math.floor(b.y / 24);
        if (rowA !== rowB) return rowA - rowB;
        return a.x - b.x;
      });

      // Limit to top 20 valid rooms to avoid clutter
      const rooms: Room[] = boxes.slice(0, 20).map((b, i) => ({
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
