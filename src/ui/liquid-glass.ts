import { liquidMapWithin } from "./liquid-map";

const BAND = 14;
const SVG = "http://www.w3.org/2000/svg";

let count = 0;

/**
 * Gives `card` (the bar, or a panel from it) a liquid glass backdrop: an SVG displacement
 * filter that `backdrop-filter` reads through the `--bl-liquid` custom property (history.css
 * applies it only to a floating bar). The filter covers the card's glass layer, which reaches
 * past the card by `--bl-glass-reach` blurs; the map bends only inside the card's own shape and
 * is redrawn when the card resizes or the glass values change. Chromium supports `url()` in
 * `backdrop-filter`; elsewhere the property is dropped and the plain blur remains. Returns a
 * function that removes the filter.
 */
export function liquidGlass(card: HTMLElement): () => void {
  count += 1;
  const id = `liquid-glass-${count}`;
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  const filter = document.createElementNS(SVG, "filter");
  filter.id = id;
  filter.setAttribute("x", "0");
  filter.setAttribute("y", "0");
  filter.setAttribute("width", "100%");
  filter.setAttribute("height", "100%");
  filter.setAttribute("color-interpolation-filters", "sRGB");
  const image = document.createElementNS(SVG, "feImage");
  image.setAttribute("preserveAspectRatio", "none");
  image.setAttribute("result", "map");
  const displace = document.createElementNS(SVG, "feDisplacementMap");
  displace.setAttribute("in", "SourceGraphic");
  displace.setAttribute("in2", "map");
  const bend = (): void => {
    const value = getComputedStyle(document.documentElement).getPropertyValue("--bl-glass-bend");
    const scale = Number.parseFloat(value);
    displace.setAttribute("scale", String(Number.isFinite(scale) ? scale : 0));
  };
  bend();
  displace.setAttribute("xChannelSelector", "R");
  displace.setAttribute("yChannelSelector", "G");
  filter.append(image, displace);
  svg.append(filter);
  document.body.append(svg);

  let size = "";
  let frame = 0;
  const draw = (): void => {
    frame = 0;
    // The glass layer covers the card's border box and reaches `out` past it on every side.
    const style = getComputedStyle(card);
    const width = Math.round(card.offsetWidth);
    const height = Math.round(card.offsetHeight);
    const radius = Number.parseFloat(style.borderTopLeftRadius) || 0;
    const blur = Number.parseFloat(style.getPropertyValue("--bl-glass-blur")) || 0;
    const reach = Number.parseFloat(style.getPropertyValue("--bl-glass-reach")) || 0;
    const out = Math.round(blur * reach);
    const next = `${width}x${height}+${out}`;
    if (width === 0 || height === 0 || next === size) return;
    size = next;
    const canvas = document.createElement("canvas");
    canvas.width = width + out * 2;
    canvas.height = height + out * 2;
    const context = canvas.getContext("2d");
    if (context === null) return;
    const map = liquidMapWithin(width, height, radius, BAND, out);
    context.putImageData(new ImageData(map, canvas.width), 0, 0);
    image.setAttribute("href", canvas.toDataURL());
    image.setAttribute("width", String(canvas.width));
    image.setAttribute("height", String(canvas.height));
    card.style.setProperty("--bl-liquid", `url(#${id})`);
  };
  // One redraw a frame at most, while a row of the bar grows open.
  const observer = new ResizeObserver(() => {
    if (frame === 0) frame = requestAnimationFrame(draw);
  });
  observer.observe(card);
  // The glass playground changes the bend while the page is open.
  const change = (): void => {
    bend();
    if (frame === 0) frame = requestAnimationFrame(draw);
  };
  window.addEventListener("bl-glass-change", change);
  return () => {
    observer.disconnect();
    window.removeEventListener("bl-glass-change", change);
    cancelAnimationFrame(frame);
    card.style.removeProperty("--bl-liquid");
    svg.remove();
  };
}
