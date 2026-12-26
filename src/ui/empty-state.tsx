import type { JSX } from "@solidjs/web";
import { Icon, type IconName } from "./icons";
import { Sentences } from "./sentences";

/**
 * What a list shows when it has nothing in it: a tinted icon tile and one plain sentence. It
 * settles in with a short fade so an emptied list doesn't just blink to blank.
 */
export function EmptyState(props: { icon: IconName; text: string; id?: string }): JSX.Element {
  return (
    <div id={props.id} class="empty-state flex flex-col items-center gap-3 py-10 text-center">
      <span class="inline-flex size-10 items-center justify-center rounded-row bg-accent-soft text-accent">
        <Icon name={props.icon} size={20} />
      </span>
      <Sentences class="text-muted" text={props.text} />
    </div>
  );
}
