// Browser-side photo checks: resolution against print size and a blur score (variance of the Laplacian).
export interface PhotoCheck { width: number; height: number; longEdge: number; needed: number; sharpness: number; resolutionOk: boolean; blurry: boolean; }

export const BLUR_THRESHOLD = 60; // heuristic on a 512px downscale; tune on real uploads

export function laplacianVariance(gray: Float32Array, w: number, h: number): number {
  let sum = 0, sumSq = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const v = gray[i - w] + gray[i + w] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
    sum += v; sumSq += v * v; n++;
  }
  if (!n) return 0;
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

export async function checkPhoto(file: File, neededLongEdge: number): Promise<PhotoCheck> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 512 / Math.max(bmp.width, bmp.height));
  const w = Math.max(3, Math.round(bmp.width * scale)), h = Math.max(3, Math.round(bmp.height * scale));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!; ctx.drawImage(bmp, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const sharpness = laplacianVariance(gray, w, h);
  const longEdge = Math.max(bmp.width, bmp.height);
  return { width: bmp.width, height: bmp.height, longEdge, needed: neededLongEdge, sharpness, resolutionOk: longEdge >= neededLongEdge, blurry: sharpness < BLUR_THRESHOLD };
}
