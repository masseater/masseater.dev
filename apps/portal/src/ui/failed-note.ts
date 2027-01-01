import { verbatim } from "@r_masseater/plover";
import { Text, tones } from "@r_masseater/plover/ui";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const FailedNote = <Msg>(
  html: Html.H<Msg>,
  failure: Option.Option<string>,
): ReturnType<Html.H<Msg>["p"]["attr"]> | null =>
  pipe(
    failure,
    Option.map((text) =>
      Text(html.p, { size: "sm", tone: tones().destructive })
        .attr("role", "alert")
        .children(verbatim(text)),
    ),
    Option.getOrNull,
  );
