import { useEffect, useState } from 'react';

export interface MeshCutoutBounds {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  whiteFloor?: number;
}

const DEFAULT_BOUNDS: MeshCutoutBounds = {
  cx: 0.498,
  cy: 0.287,
  rx: 0.148,
  ry: 0.164,
  whiteFloor: 244,
};

const cutoutCache = new Map<string, string>();

/**
 * Converts a pure-white (#FFFFFF) seamless studio product photo into a
 * true transparent PNG data URL using edge-connected flood fill plus
 * superellipse mesh-gap keying, preserving the matte product frame.
 */
export function useTransparentCutout(
  src: string,
  bounds: MeshCutoutBounds = DEFAULT_BOUNDS
): {
  resolvedSrc: string;
  isCutoutReady: boolean;
} {
  const cacheKey = `${src}:${bounds.cx}:${bounds.cy}:${bounds.rx}:${bounds.ry}:${bounds.whiteFloor ?? 244}`;

  const [resolvedSrc, setResolvedSrc] = useState<string>(
    () => cutoutCache.get(cacheKey) ?? src
  );
  const [isCutoutReady, setIsCutoutReady] = useState<boolean>(() =>
    cutoutCache.has(cacheKey)
  );

  useEffect(() => {
    if (cutoutCache.has(cacheKey)) {
      setResolvedSrc(cutoutCache.get(cacheKey)!);
      setIsCutoutReady(true);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) return;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isPureStudioWhite = (idx: number): boolean => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          return minC >= 244 && maxC - minC <= 14;
        };

        const enqueue = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          if (!isPureStudioWhite(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 1; y < h - 1; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const p = idx * 4;
          data[p + 3] = 0;

          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) enqueue(x - 1, y);
          if (x < w - 1) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y < h - 1) enqueue(x, y + 1);
        }

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const hasErasedNeighbor =
              visited[idx - 1] ||
              visited[idx + 1] ||
              visited[idx - w] ||
              visited[idx + w];
            if (hasErasedNeighbor) {
              const p = idx * 4;
              const minC = Math.min(data[p], data[p + 1], data[p + 2]);
              if (minC >= 230) {
                const factor = Math.max(0, Math.min(1, (248 - minC) / 18));
                data[p + 3] = Math.round(data[p + 3] * factor);
              }
            }
          }
        }

        // Clear pure white studio gaps inside the diamond mesh superellipse
        const { cx, cy, rx, ry, whiteFloor = 244 } = bounds;
        const xStart = Math.floor((cx - rx) * w);
        const xEnd = Math.ceil((cx + rx) * w);
        const yStart = Math.floor((cy - ry) * h);
        const yEnd = Math.ceil((cy + ry) * h);

        for (let y = Math.max(0, yStart); y < Math.min(h, yEnd); y++) {
          const ny = Math.abs((y / h - cy) / ry);
          for (let x = Math.max(0, xStart); x < Math.min(w, xEnd); x++) {
            const nx = Math.abs((x / w - cx) / rx);
            if (Math.pow(nx, 2.8) + Math.pow(ny, 2.8) <= 1.0) {
              const p = (y * w + x) * 4;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const minC = Math.min(r, g, b);
              const maxC = Math.max(r, g, b);
              if (minC >= whiteFloor && maxC - minC <= 14) {
                data[p + 3] = 0;
              } else if (minC >= whiteFloor - 16 && maxC - minC <= 16) {
                const factor = Math.max(
                  0,
                  Math.min(1, (whiteFloor - minC) / 16)
                );
                data[p + 3] = Math.round(data[p + 3] * factor);
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const url = canvas.toDataURL('image/png');
        cutoutCache.set(cacheKey, url);
        if (!cancelled) {
          setResolvedSrc(url);
          setIsCutoutReady(true);
        }
      } catch {
        // Keep original source if canvas manipulation fails
      }
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [cacheKey, src, bounds]);

  return { resolvedSrc, isCutoutReady };
}
