import { expect, test } from "bun:test";
import { liquidMap, liquidMapWithin } from "../src/ui/liquid-map";

const at = (data: Uint8ClampedArray, width: number, x: number, y: number): number[] =>
  Array.from(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4));

test("the middle of the bar is left in place", () => {
  const data = liquidMap(200, 60, 16, 14);
  expect(data).toHaveLength(200 * 60 * 4);
  expect(at(data, 200, 100, 30)).toEqual([128, 128, 128, 255]);
});

test("each edge pushes outward, strongest at the rim", () => {
  const data = liquidMap(200, 60, 16, 14);
  const [leftRim = 0] = at(data, 200, 0, 30);
  const [leftIn = 0] = at(data, 200, 8, 30);
  expect(leftRim).toBeLessThan(leftIn);
  expect(leftIn).toBeLessThan(128);
  expect(at(data, 200, 199, 30)[0]).toBeGreaterThan(128);
  expect(at(data, 200, 100, 0)[1]).toBeLessThan(128);
  expect(at(data, 200, 100, 59)[1]).toBeGreaterThan(128);
  // Along the top edge nothing moves sideways.
  expect(at(data, 200, 100, 0)[0]).toBe(128);
});

test("corners push along the diagonal", () => {
  const data = liquidMap(200, 60, 16, 14);
  const [r = 0, g = 0] = at(data, 200, 2, 2);
  expect(r).toBeLessThan(128);
  expect(g).toBeLessThan(128);
  const [r2 = 0, g2 = 0] = at(data, 200, 197, 57);
  expect(r2).toBeGreaterThan(128);
  expect(g2).toBeGreaterThan(128);
});

test("an empty or tiny size gives a map that fits it", () => {
  expect(liquidMap(0, 40, 16, 14)).toHaveLength(0);
  expect(liquidMap(-5, 3.7, 16, 14)).toHaveLength(0);
  expect(liquidMap(4, 4, 16, 14)).toHaveLength(64);
});

test("a map that reaches past the shape is flat out there and the shape's own map inside", () => {
  const inner = liquidMap(20, 10, 4, 3);
  const map = liquidMapWithin(20, 10, 4, 3, 5);
  expect(map.length).toBe(30 * 20 * 4);
  const pixel = (x: number, y: number): number[] =>
    Array.from(map.subarray((y * 30 + x) * 4, (y * 30 + x) * 4 + 4));
  expect(pixel(0, 0)).toEqual([128, 128, 128, 255]);
  expect(pixel(29, 19)).toEqual([128, 128, 128, 255]);
  expect(pixel(4, 10)).toEqual([128, 128, 128, 255]);
  for (const [x, y] of [
    [0, 0],
    [10, 0],
    [19, 9],
    [0, 5]
  ] as const) {
    expect(pixel(x + 5, y + 5)).toEqual(
      Array.from(inner.subarray((y * 20 + x) * 4, (y * 20 + x) * 4 + 4))
    );
  }
  expect(liquidMapWithin(4, 4, 2, 2, 0)).toEqual(liquidMap(4, 4, 2, 2));
});
