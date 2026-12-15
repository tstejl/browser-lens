/** What the delete confirmation says about a selection. */
export interface ConfirmText {
  readonly title: string;
  /** Lines under the title, in order. `kept` is about keep-list pages; `final` is always last. */
  readonly facts: readonly { readonly kind: "kept" | "final"; readonly text: string }[];
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

/**
 * The question and facts shown before a selection is deleted. The title names everything that
 * goes, hidden hops included; a line warns when keep-list pages are among them.
 */
export function confirmText(selection: {
  pages: number;
  hiddenHops: number;
  kept: number;
  keptWithTrackers: number;
}): ConfirmText {
  const hops = selection.hiddenHops > 0 ? ` and ${plural(selection.hiddenHops, "hidden hop")}` : "";
  const facts: { kind: "kept" | "final"; text: string }[] = [];
  if (selection.kept > 0) {
    const what = selection.kept === 1 ? "is a kept page" : "are kept pages";
    const tracked = selection.keptWithTrackers === selection.kept ? " with trackers" : "";
    facts.push({ kind: "kept", text: `${String(selection.kept)} ${what}${tracked}` });
  }
  facts.push({ kind: "final", text: "This can't be undone" });
  return { title: `Delete ${plural(selection.pages, "page")}${hops}?`, facts };
}

/** What the toast says once a deletion is done: what went, and the hidden hops that went with it. */
export function doneText(
  deleted: { pages: number; hiddenHops: number },
  noun: { one: string; many: string } = { one: "page", many: "pages" }
): { title: string; detail?: string } {
  const title = `${plural(deleted.pages, noun.one, noun.many)} deleted`;
  return deleted.hiddenHops > 0
    ? { title, detail: `and ${plural(deleted.hiddenHops, "hidden hop")} with them` }
    : { title };
}
