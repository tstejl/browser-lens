import { liquidMap } from "./liquid-map";

const RADIUS = 16;
const BAND = 14;
const SCALE = 36;
const SVG = "http://www.w3.org/2000/svg";

let count = 0;

/**
 * Gives `card` a liquid glass backdrop: an SVG displacement filter, sized to the card and
 * redrawn when it resizes, that `backdrop-filter` reads through the `--bl-liquid` custom
 * property (history.css applies it only to a floating bar). Chromium supports `url()` in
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
  displace.setAttribute("scale", String(SCALE));
  displace.setAttribute("xChannelSelector", "R");
  displace.setAttribute("yChannelSelector", "G");
  filter.append(image, displace);
  svg.append(filter);
  document.body.append(svg);

  let size = "";
  let frame = 0;
  const draw = (): void => {
    frame = 0;
    const width = Math.round(card.offsetWidth);
    const height = Math.round(card.offsetHeight);
    const next = `${width}x${height}`;
    if (width === 0 || height === 0 || next === size) return;
    size = next;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context === null) return;
    context.putImageData(new ImageData(liquidMap(width, height, RADIUS, BAND), width), 0, 0);
    image.setAttribute("href", canvas.toDataURL());
    image.setAttribute("width", String(width));
    image.setAttribute("height", String(height));
    card.style.setProperty("--bl-liquid", `url(#${id})`);
  };
  // One redraw a frame at most, while a row of the bar grows open.
  const observer = new ResizeObserver(() => {
    if (frame === 0) frame = requestAnimationFrame(draw);
  });
  observer.observe(card);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    card.style.removeProperty("--bl-liquid");
    svg.remove();
  };
}
