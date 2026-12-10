import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import type { ExploreMessage } from "#/explore/messages.ts";
import type { JoinRow, StackRow } from "#/explore/rows.ts";
import { percent } from "#/format.ts";
import { chordMoveName } from "#/song/index.ts";

import { Actions, PlacedCell, Where } from "./cells.ts";
import type { Listing } from "./cells.ts";

/** @hime5 nembrook.tables.none */
const NONE = 0;

/** @hime5 nembrook.tables.actions */
const ACTIONS = "操作";

/** @hime5 nembrook.tables.heads */
const HEADS = {
  stack: ["重ねる曲、原曲の位置、移調", "半音のぶつかり", "コードの一致", "長さ", "置いた小節"],
  join: ["出る所", "入る所と移調", "コードの動き", "キーの近さ", "置いた小節"],
} as const;

/** @hime5 nembrook.tables.listen */
const LISTEN = { stack: "重ねを聴く", join: "つなぎを聴く" } as const;

/** @hime5 nembrook.explore.tables.row */
type Row = HtmlElement<ExploreMessage, "tr">;

const StackLine = (listing: Listing, { stack, source, mine, pick }: StackRow): Row => {
  const { html } = listing;
  const lines = pipe(
    stack.songs,
    Arr.map(({ key, bar, shift }) =>
      Where({
        listing,
        spot: { key, bar, shift: Option.some(shift), mine: Option.isSome(mine) },
      }),
    ),
  );
  return html.tr
    .key(pick.play)
    .children(
      html.th.attr("scope", "row").children(lines),
      html.td.class("m", stack.clash > NONE && "bad").children(String(stack.clash)),
      html.td.class("m").children(percent(stack.chordAgree)),
      html.td.class("m").children(`${stack.bars} 小節`),
      PlacedCell({ listing, source }),
      Actions({ listing, pick, mine, listen: LISTEN.stack }),
    );
};

const JoinLine = (listing: Listing, { join, source, mine, pick }: JoinRow): Row => {
  const { html } = listing;
  const out = Where({
    listing,
    spot: { ...join.from, shift: Option.none(), mine: Option.isSome(mine) },
  });
  const into = Where({
    listing,
    spot: { ...join.to, shift: Option.some(join.shift), mine: false },
  });
  const move = pipe(
    Option.fromNullOr(join.chordMove),
    Option.map(chordMoveName),
    Option.getOrElse(() => ""),
  );
  return html.tr
    .key(pick.play)
    .children(
      html.th.attr("scope", "row").children(out),
      html.td(into),
      html.td(move),
      html.td.class("m").children(percent(join.keyFit)),
      PlacedCell({ listing, source }),
      Actions({ listing, pick, mine, listen: LISTEN.join }),
    );
};

const Head = (
  { html }: Listing,
  heads: readonly string[],
): HtmlElement<ExploreMessage, "thead"> => {
  const cells = pipe(
    heads,
    Arr.map((head) => html.th.key(head).attr("scope", "col").children(head)),
  );
  const actions = html.th.attr("scope", "col").children(html.span.class("sr").children(ACTIONS));
  return html.thead(html.tr(cells, actions));
};

const Framed = (
  listing: Listing,
  heads: readonly string[],
  rows: readonly Row[],
): HtmlElement<ExploreMessage, "div"> => {
  const { html } = listing;
  const table = html.table.class("cands").children(Head(listing, heads), html.tbody(rows));
  return html.div.class("scroll").children(table);
};

/** @stability experimental */
export const StackTable = ({
  listing,
  rows,
}: Readonly<{ listing: Listing; rows: readonly StackRow[] }>): HtmlElement<
  ExploreMessage,
  "div"
> => {
  const lines = pipe(
    rows,
    Arr.map((row) => StackLine(listing, row)),
  );
  return Framed(listing, HEADS.stack, lines);
};

/** @stability experimental */
export const JoinTable = ({
  listing,
  rows,
}: Readonly<{ listing: Listing; rows: readonly JoinRow[] }>): HtmlElement<
  ExploreMessage,
  "div"
> => {
  const lines = pipe(
    rows,
    Arr.map((row) => JoinLine(listing, row)),
  );
  return Framed(listing, HEADS.join, lines);
};
