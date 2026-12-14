import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { IconNode } from "lucide";

/**
 * @hime5 decision-bench.note-list.note
 * @stability experimental
 */
export type Note = Readonly<{ icon: IconNode; text: LocalizedText }>;

/** @stability experimental */
export const NoteList = <Msg>({
  html,
  notes,
}: Readonly<{ html: Html.H<Msg>; notes: readonly Note[] }>): HtmlElement<Msg, "ul"> =>
  html.ul
    .class("text-muted-foreground flex flex-col gap-1.5 text-sm")
    .attr("role", "list")
    .children(
      pipe(
        notes,
        Arr.map(({ icon, text }) =>
          html.li
            .key(text)
            .class("flex items-start gap-2 [&>svg]:mt-0.5")
            .children(Icon({ html, node: icon }), text),
        ),
      ),
    );
