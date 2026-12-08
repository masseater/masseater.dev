import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import {
  NumberCell,
  SongCell,
  compactGap,
  compactViews,
  gap,
  views,
} from "#/shared/ranking/index.ts";
import type { Ranked } from "#/shared/ranking/index.ts";

/** @hime5 nimado.summary-row.youtube-leads */
const YOUTUBE_LEADS = "text-youtube-lead";

/** @hime5 nimado.summary-row.nico-leads */
const NICO_LEADS = "text-nico-lead";

/** @hime5 nimado.summary-row.no-gap */
const NO_GAP = "text-muted-foreground";

/** @hime5 nimado.summary-row.no-tone */
const NO_TONE = "";

/** @hime5 nimado.summary-row.zero */
const ZERO = 0;

const gapTone = (value: Option.Option<number>): string =>
  Option.match(value, {
    onNone: () => NO_GAP,
    onSome: (count) => {
      if (count >= ZERO) {
        return YOUTUBE_LEADS;
      }
      return NICO_LEADS;
    },
  });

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
}>): HtmlElement<Msg, "tr"> =>
  html.tr.class("hover:bg-muted/50 border-b").children(
    html.td
      .class("text-muted-foreground py-2 pr-2 text-right align-top tabular-nums")
      .children(rank.toString()),
    html.td.class("py-2 align-top").children(SongCell({ html, entry, open, onToggle })),
    NumberCell({ html, full: views(entry.nico), compact: compactViews(entry.nico), tone: NO_TONE }),
    youtube &&
      NumberCell({
        html,
        full: views(entry.youtube),
        compact: compactViews(entry.youtube),
        tone: NO_TONE,
      }),
    youtube &&
      NumberCell({
        html,
        full: gap(entry.gap),
        compact: compactGap(entry.gap),
        tone: gapTone(entry.gap),
      }),
  );
