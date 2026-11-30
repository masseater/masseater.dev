import { Mount } from "@effect/ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, Schema, Stream } from "effect";

import { DesignSchema } from "#/features/render-medley/index.ts";
import { TimelinePageMessage } from "#/pages/timeline/model/messages.ts";
import type { TimelineMessage } from "#/pages/timeline/model/messages.ts";
import { midiDesign, midiKey } from "#/pages/timeline/model/midi-design.ts";

import type { Sheet } from "./board.ts";

const NONE = 0;
const SETTLE = "700 millis";

/** @stability experimental */
export const SettledTable = Mount.makeStream(
  "SettledTable",
  { args: { key: Schema.String, design: DesignSchema } },
  (_node, args, changes) =>
    Stream.make(args).pipe(
      Stream.concat(changes),
      Stream.changesWith((before, after) => before.key === after.key),
      Stream.debounce(SETTLE),
    ),
);

/** @stability experimental */
export const Preparation = ({
  html,
  work,
  project,
}: Sheet): Option.Option<HtmlElement<TimelineMessage, "div">> => {
  const design = midiDesign({ blocks: work.blocks, bpm: project.bpm });
  if (design.bars === NONE) {
    return Option.none();
  }
  const settled = SettledTable({ key: midiKey(design), design }).pipe(
    Mount.map((table) => TimelinePageMessage.SettledTable(table)),
  );
  return Option.some(html.div.attr("hidden", "").onMount(settled));
};
