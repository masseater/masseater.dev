import { Platform } from "@masseater.dev/nimado";
import { TableCell, TableRow, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { NumberCell, SongCell, compactGap, compactViews, gap, views } from "#/ranking/index.ts";
import type { GapTone, Ranked } from "#/ranking/index.ts";

/** @hime5 nimado.summary-row.zero */
const ZERO = 0;

const gapTone = (count: number): GapTone => {
  if (count >= ZERO) {
    return Platform.enums.youtube;
  }
  return Platform.enums.nico;
};

/** @stability experimental */
export const SummaryRow = <Msg>({
  html,
  entry,
  rank,
  open,
  onToggle,
  youtube,
}: Readonly<{
  html: Html.H<Msg>;
  entry: Ranked;
  rank: number;
  open: boolean;
  onToggle: Msg;
  youtube: boolean;
}>): HtmlElement<Msg, "tr"> => {
  const shownTone = entry.gap.pipe(Option.map(gapTone), Option.getOrUndefined);
  return TableRow(html).children(
    Text(TableCell(html, { numeric: true }), { quiet: true }).children(rank.toString()),
    TableCell(html).children(SongCell({ html, entry, open, onToggle })),
    NumberCell({ html, full: views(entry.nico), compact: compactViews(entry.nico) }),
    youtube &&
      NumberCell({ html, full: views(entry.youtube), compact: compactViews(entry.youtube) }),
    youtube &&
      NumberCell({
        html,
        full: gap(entry.gap),
        compact: compactGap(entry.gap),
        tone: shownTone,
      }),
  );
};
