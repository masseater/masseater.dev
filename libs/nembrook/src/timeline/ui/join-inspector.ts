import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import { Asked } from "#/ask-claude/index.ts";
import { signed } from "#/format.ts";
import { PlayButton } from "#/preview-audio/index.ts";
import { JOIN_KINDS, openRequest } from "#/project/index.ts";
import type { Block, JoinKind } from "#/project/index.ts";
import type { Song } from "#/song/index.ts";
import {
  PROTOTYPE,
  TimelinePageMessage,
  seamPlayId,
  KIND_NAMES,
  enteringAt,
  leavingAt,
  memoOf,
} from "#/timeline/model/index.ts";
import type { Markup, TimelineMessage, Crossing } from "#/timeline/model/index.ts";

import type { Board } from "./board.ts";

/** @hime5 nembrook.join-inspector.next */
const NEXT = 1;

/** @hime5 nembrook.join-inspector.rows */
const ROWS = 3;

/** @hime5 nembrook.join-inspector.copy */
const COPY = {
  out: "出る所",
  into: "入る所",
  kinds: "つなぎ方",
  memo: "メモ",
  play: "前後 2 小節を聴く",
  ask: "Claude に試作を頼む",
} as const;

/** @hime5 nembrook.timeline.ui.join-inspector.part */
type Part = HtmlElement<TimelineMessage, "div">;

/** @hime5 nembrook.timeline.ui.join-inspector.side */
interface Side {
  readonly label: string;
  readonly song: Song;
  readonly block: Block;
  readonly at: string;
}

const SideCell = (html: Markup, { label, song, block, at }: Side): Part =>
  html.div(
    html.span.class("cap").children(label),
    html.span.class("strong").children(`${song.title} `, html.span.class("mono").children(at)),
    html.span.class("cap mono").children(`原曲 ${song.bpm} BPM　移調 ${signed(block.shift)}`),
  );

const Seg = (
  html: Markup,
  { seam, note }: Crossing,
  kind: JoinKind,
): HtmlElement<TimelineMessage, "button"> =>
  html.button
    .key(kind)
    .class("seg", note.kind === kind && "on")
    .attrs({ type: "button", "aria-pressed": `${note.kind === kind}` })
    .on("click", TimelinePageMessage.ClickedJoinKind({ id: seam.id, kind }))
    .children(KIND_NAMES[kind]);

const Summary = (html: Markup, crossing: Crossing): Part => {
  const { seam, out, into } = crossing;
  const headline = html.div
    .class("headline")
    .children(
      html.h2(`${out.title} から ${into.title} へ`),
      html.span.class("cap mono").children(`小節 ${seam.at} と ${seam.at + NEXT} の間`),
    );
  const pair = html.div
    .class("pair")
    .children(
      SideCell(html, { label: COPY.out, song: out, block: seam.before, at: leavingAt(crossing) }),
      SideCell(html, { label: COPY.into, song: into, block: seam.after, at: enteringAt(crossing) }),
    );
  const segs = pipe(
    JOIN_KINDS,
    Arr.map((kind) => Seg(html, crossing, kind)),
  );
  const kinds = html.div
    .class("segs")
    .attrs({ role: "group", "aria-label": COPY.kinds })
    .children(segs);
  return html.div.class("col").children(headline, pair, kinds);
};

const Memo = ({ html, model }: Board, { seam: { id }, note }: Crossing): Part => {
  const area = html.textarea
    .attrs({ id: "memo", rows: String(ROWS) })
    .value(memoOf({ model, note }))
    .on("input", ({ value }) => TimelinePageMessage.UpdatedMemo({ id, value }))
    .on("change", TimelinePageMessage.ChangedMemo({ id }));
  return html.div
    .class("grow")
    .children(html.label.class("cap").attr("for", "memo").children(COPY.memo), area);
};

const Acts = ({ html, playback, work }: Board, { seam: { id } }: Crossing): Part => {
  const play = PlayButton({
    html,
    playback,
    id: seamPlayId(id),
    label: COPY.play,
    text: Option.some(COPY.play),
    onPress: TimelinePageMessage.ClickedPlaySeam({ id }),
  });
  const ask = html.button
    .class("btn")
    .attr("type", "button")
    .on("click", TimelinePageMessage.ClickedAskSeam({ id }))
    .children(COPY.ask);
  const asked = openRequest({ requests: work.requests, kind: PROTOTYPE, ref: Option.some(id) });
  const state = Option.match(asked, {
    onNone: () => ask,
    onSome: (request) => Asked({ html, request }),
  });
  return html.div.class("acts").children(play, state);
};

/** @stability experimental */
export const JoinInspector = ({
  board,
  crossing,
}: Readonly<{ board: Board; crossing: Crossing }>): HtmlElement<TimelineMessage, "section"> => {
  const { html } = board;
  const notes = html.div.class("col").children(Memo(board, crossing), Acts(board, crossing));
  return html.section
    .key(`join:${crossing.seam.id}`)
    .class("inspect")
    .attr("data-ask", PROTOTYPE)
    .children(Summary(html, crossing), notes);
};
