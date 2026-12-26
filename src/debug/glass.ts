import * as v from "valibot";

/*
 * The Glass section of the debug panel: the values that shape the one glass material, the CSS
 * custom properties they become, and the lowest text contrast they give. The defaults are what
 * src/ui/theme.css ships; a set worth keeping is copied there by hand.
 */

const percent = v.pipe(v.number(), v.minValue(0), v.maxValue(100));

const GlassSchema = v.object({
  /** Fill opacity, %, light and dark. */
  fillLight: percent,
  fillDark: percent,
  /** Backdrop blur, px. */
  blur: v.pipe(v.number(), v.minValue(0), v.maxValue(48)),
  /** Backdrop saturation, %. */
  saturate: v.pipe(v.number(), v.minValue(100), v.maxValue(300)),
  /** How far the backdrop bends near the rim, px. */
  bend: v.pipe(v.number(), v.minValue(0), v.maxValue(80)),
  /** Rim (border) opacity, %. */
  rimLight: percent,
  rimDark: percent,
  /** Fill of buttons and fields on the glass, %. */
  controlLight: percent,
  controlDark: percent,
  /** Shadow strength, % of today's. */
  shadow: v.pipe(v.number(), v.minValue(0), v.maxValue(200)),
  /** Between the bar and a panel, px. */
  gap: v.pipe(v.number(), v.minValue(0), v.maxValue(24)),
  /** How far past its edge the glass reads the page, in % of the blur. Added later, so stored
      values without it take the default. */
  reach: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(500)), 300)
});

export type Glass = v.InferOutput<typeof GlassSchema>;

/** What src/ui/theme.css ships. */
export const GLASS_DEFAULT: Glass = {
  fillLight: 62,
  fillDark: 60,
  blur: 12,
  saturate: 180,
  bend: 24,
  rimLight: 90,
  rimDark: 16,
  controlLight: 55,
  controlDark: 4,
  shadow: 100,
  gap: 8,
  reach: 300
};

export const GLASS_PRESETS: Readonly<Record<"thin" | "middle" | "thick", Glass>> = {
  /** The bar as PR 56 shipped it. */
  thin: { ...GLASS_DEFAULT, fillLight: 42, fillDark: 40, blur: 3, saturate: 190, bend: 36 },
  middle: GLASS_DEFAULT,
  /** Option A of the mockups. */
  thick: { ...GLASS_DEFAULT, fillLight: 80, fillDark: 80, blur: 24, saturate: 160, bend: 16 }
};

export function parseGlass(value: unknown): Glass {
  const result = v.safeParse(GlassSchema, value);
  return result.success ? result.output : GLASS_DEFAULT;
}

/** `token` at `percent` opacity; the tokens are in src/ui/theme.css. */
function mixed(token: string, opacity: number): string {
  return `color-mix(in srgb, var(--bl-${token}) ${round(opacity)}%, transparent)`;
}

/** Each mode's own opacity of a light-dark token. */
function modes(token: string, light: number, dark: number): string {
  return `light-dark(${mixed(token, light)}, ${mixed(token, dark)})`;
}

function shadow(strength: number): string {
  const shade = (light: number, dark: number): string =>
    modes("glass-shade", light * strength, dark * strength);
  return [
    `inset 0 1px 0 ${modes("glass-shine", 95, 18)}`,
    `inset 0 -1px 0 ${modes("glass-shine", 35, 5)}`,
    `0 0 0 1px ${shade(8, 50)}`,
    `0 8px 20px ${shade(12, 60)}`,
    `0 24px 48px ${shade(16, 70)}`
  ].join(", ");
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

/** The custom properties on <html> that override the theme's glass tokens. */
export function glassVars(glass: Glass): Record<string, string> {
  return {
    "--bl-glass": modes("glass-tint", glass.fillLight, glass.fillDark),
    "--bl-glass-rim": modes("glass-shine", glass.rimLight, glass.rimDark),
    "--bl-glass-control": modes("glass-shine", glass.controlLight, glass.controlDark),
    "--bl-glass-blur": `${glass.blur}px`,
    "--bl-glass-saturate": String(glass.saturate / 100),
    "--bl-glass-bend": String(glass.bend),
    "--bl-glass-shadow": shadow(glass.shadow / 100),
    "--bl-pop-gap": `${glass.gap}px`,
    "--bl-glass-reach": String(glass.reach / 100)
  };
}

type Rgb = readonly [number, number, number];

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.040_45 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

function over(top: Rgb, alpha: number, under: Rgb): Rgb {
  return [0, 1, 2].map(
    (i) => (top[i] ?? 0) * alpha + (under[i] ?? 0) * (1 - alpha)
  ) as unknown as Rgb;
}

/**
 * The lowest contrast of any text color on the glass, and on a control's fill on the glass, laid
 * over each page surface a list shows under the bar. The blur, which averages rows into those
 * surfaces, is not modeled.
 */
export function lowestContrast(
  glass: Glass,
  mode: "light" | "dark",
  colors: { readonly text: readonly Rgb[]; readonly surfaces: readonly Rgb[] }
): number {
  const tint: Rgb = mode === "light" ? [255, 255, 255] : [40, 43, 50];
  const fill = (mode === "light" ? glass.fillLight : glass.fillDark) / 100;
  const control = (mode === "light" ? glass.controlLight : glass.controlDark) / 100;
  let lowest = Number.POSITIVE_INFINITY;
  for (const surface of colors.surfaces) {
    const sheet = over(tint, fill, surface);
    const button = over([255, 255, 255], control, sheet);
    for (const text of colors.text) {
      lowest = Math.min(lowest, contrast(text, sheet), contrast(text, button));
    }
  }
  return lowest;
}
