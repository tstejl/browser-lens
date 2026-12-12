import { planCascade, type CascadeLookups, type SkipReason } from "../cascade/plan";

export interface DeletionPreview {
  readonly pages: readonly string[];
  /** Hidden hops that cascade delete will remove with these pages. */
  readonly hops: readonly string[];
  /** Hidden hops that will stay, with the reason. */
  readonly keptHops: readonly { readonly url: string; readonly reason: SkipReason }[];
  readonly cascadeEnabled: boolean;
}

export async function previewDeletion(
  pages: readonly string[],
  lookups: CascadeLookups,
  cascadeEnabled: boolean
): Promise<DeletionPreview> {
  if (!cascadeEnabled) return { pages, hops: [], keptHops: [], cascadeEnabled };
  const plan = await planCascade(pages, lookups);
  return { pages, hops: plan.deleteUrls, keptHops: plan.skipped, cascadeEnabled };
}

export function describePreview(preview: DeletionPreview): string {
  const pages = `${String(preview.pages.length)} page${preview.pages.length === 1 ? "" : "s"}`;
  if (!preview.cascadeEnabled) return `This removes ${pages}. Cascade delete is off.`;
  const hops = `${String(preview.hops.length)} hidden hop${preview.hops.length === 1 ? "" : "s"}`;
  const kept =
    preview.keptHops.length > 0 ? ` ${String(preview.keptHops.length)} hop(s) will be kept.` : "";
  return `This removes ${pages} and ${hops}.${kept}`;
}
