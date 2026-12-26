/**
 * The displacement map behind the floating bar's liquid glass, as RGBA pixels for an
 * `feDisplacementMap` with x read from red and y from green. Mid-grey (128) leaves a pixel in
 * place. Within `band` pixels of the rounded edge the map pushes outward along the edge's normal,
 * strongest at the rim and fading in with the square of the distance, so the backdrop seems to
 * bend around the edge as it would under thick glass. The middle stays flat and undistorted.
 */
export function liquidMap(
  width: number,
  height: number,
  radius: number,
  band: number
): Uint8ClampedArray<ArrayBuffer> {
  const w = Math.max(0, Math.floor(width));
  const h = Math.max(0, Math.floor(height));
  const r = Math.min(radius, w / 2, h / 2);
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [nx, ny, depth] = normal(x + 0.5, y + 0.5, w, h, r);
      const strength = depth < band ? (1 - depth / band) ** 2 : 0;
      const i = (y * w + x) * 4;
      data[i] = 128 + nx * strength * 127;
      data[i + 1] = 128 + ny * strength * 127;
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  return data;
}

/** The outward normal at the nearest edge of a rounded rectangle, and the distance to it. */
function normal(x: number, y: number, w: number, h: number, r: number): [number, number, number] {
  // In a corner, measure from the corner circle's center.
  const cx = Math.min(Math.max(x, r), w - r);
  const cy = Math.min(Math.max(y, r), h - r);
  const dx = x - cx;
  const dy = y - cy;
  const out = Math.hypot(dx, dy);
  if (out > 0) return [dx / out, dy / out, Math.max(0, r - out)];
  const left = x;
  const right = w - x;
  const top = y;
  const bottom = h - y;
  const nearest = Math.min(left, right, top, bottom);
  if (nearest === left) return [-1, 0, left];
  if (nearest === right) return [1, 0, right];
  if (nearest === top) return [0, -1, top];
  return [0, 1, bottom];
}

/**
 * The same map for a layer that reaches `out` pixels past the shape on every side: flat
 * (mid-grey) out there, so the page beyond the edge is read in place, and `liquidMap` inside.
 */
export function liquidMapWithin(
  width: number,
  height: number,
  radius: number,
  band: number,
  out: number
): Uint8ClampedArray<ArrayBuffer> {
  const w = Math.max(0, Math.floor(width));
  const h = Math.max(0, Math.floor(height));
  const o = Math.max(0, Math.floor(out));
  const full = w + o * 2;
  const data = new Uint8ClampedArray(full * (h + o * 2) * 4).fill(128);
  const inner = liquidMap(w, h, radius, band);
  for (let y = 0; y < h; y++) {
    data.set(inner.subarray(y * w * 4, (y + 1) * w * 4), ((y + o) * full + o) * 4);
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return data;
}
