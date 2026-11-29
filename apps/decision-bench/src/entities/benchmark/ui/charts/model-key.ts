import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

import { displayLabel } from "#/entities/benchmark/model/display-label.ts";
import { colorOf } from "#/entities/benchmark/model/model-color.ts";
import type { TaskEntry } from "#/entities/benchmark/model/ranking.ts";
import { ModelName } from "#/entities/benchmark/ui/model-name.ts";

/** @stability experimental */
export const ModelKey = <Msg>({
  html,
  entries,
}: Readonly<{ html: Html.H<Msg>; entries: readonly TaskEntry[] }>): HtmlElement<Msg, "ol"> =>
  html.ol
    .class(
      "text-muted-foreground grid grid-cols-2 content-start gap-x-4 gap-y-1 self-start text-xs sm:grid-cols-3",
    )
    .attr("role", "list")
    .children(
      pipe(
        entries,
        Arr.map((entry) =>
          html.li
            .key(entry.model.model)
            .class("flex items-center gap-1.5")
            .children(
              html.span
                .class("text-foreground w-5 text-right tabular-nums")
                .children(String(entry.mark)),
              ModelName({ html, color: colorOf(entry.model.model), label: displayLabel(entry) }),
            ),
        ),
      ),
    );
