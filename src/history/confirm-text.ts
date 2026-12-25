import type { Messages } from "../i18n/en";

/** What the delete confirmation says about a selection. */
export interface ConfirmText {
  readonly title: string;
  /** Lines under the title, in order. `kept` is about keep-list pages; `final` is always last. */
  readonly facts: readonly { readonly kind: "kept" | "final"; readonly text: string }[];
}

/**
 * The question and facts shown before a selection is deleted. The title names everything that
 * goes, hidden hops included; a line warns when keep-list pages are among them.
 */
export function confirmText(
  messages: Messages,
  selection: {
    pages: number;
    hiddenHops: number;
    kept: number;
    keptWithTrackers: number;
  }
): ConfirmText {
  const { confirm } = messages;
  const { kept } = selection;
  const facts: { kind: "kept" | "final"; text: string }[] = [];
  if (kept > 0) {
    const tracked = selection.keptWithTrackers === kept;
    facts.push({
      kind: "kept",
      text: tracked ? confirm.keptPagesWithTrackers(kept) : confirm.keptPages(kept)
    });
  }
  facts.push({ kind: "final", text: confirm.final });
  return { title: confirm.deletePages(selection.pages, selection.hiddenHops), facts };
}

/** What the toast says once pages are deleted: how many, and the hidden hops that went too. */
export function doneText(
  messages: Messages,
  deleted: { pages: number; hiddenHops: number }
): { title: string; detail?: string } {
  const title = messages.done.pages(deleted.pages);
  return deleted.hiddenHops > 0
    ? { title, detail: messages.done.redirectsToo(deleted.hiddenHops) }
    : { title };
}
