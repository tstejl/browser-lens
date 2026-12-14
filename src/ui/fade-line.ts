let observer: ResizeObserver | undefined;

function mark(element: Element): void {
  element.toggleAttribute("data-clipped", element.scrollWidth > element.clientWidth);
}

/**
 * Ref for a `.fade-line` element: marks it `data-clipped` while its text is wider than it, so
 * only titles that do not fit fade out. One observer serves every title on the page, and
 * removed elements drop out of it on their own.
 */
export function fadeWhenClipped(element: HTMLElement): void {
  observer ??= new ResizeObserver((items) => {
    for (const item of items) mark(item.target);
  });
  observer.observe(element);
}
