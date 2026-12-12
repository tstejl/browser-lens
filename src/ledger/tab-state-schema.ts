import * as v from "valibot";
import { EMPTY_TAB_STATE, type TabState } from "./chain-tracker";

const HopSchema = v.object({
  url: v.string(),
  kind: v.picklist(["server", "client"]),
  at: v.number()
});

const TabStateSchema = v.object({
  chain: v.nullable(
    v.object({ startedAt: v.number(), startUrl: v.string(), hops: v.array(HopSchema) })
  ),
  lastCommittedUrl: v.nullable(v.string())
});

/** Parses a stored tab state, falling back to an empty state for missing or stale data. */
export function parseTabState(value: unknown): TabState {
  const result = v.safeParse(TabStateSchema, value);
  return result.success ? result.output : EMPTY_TAB_STATE;
}
