import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, String as Str, pipe } from "effect";

import type { Block, Seam } from "#/project/index.ts";
import type { Song } from "#/song/index.ts";
import {
  BAR_WIDTH,
  LANE_HEIGHT,
  stepsOf,
  Drag,
  Selection,
  TimelinePageMessage,
  noteOf,
} from "#/timeline/model/index.ts";
import type { TimelineMessage } from "#/timeline/model/index.ts";

import type { Board } from "./board.ts";

/** @hime5 nembrook.lanes.base-layer */
const BASE_LAYER = 0;

/** @hime5 nembrook.lanes.next */
const NEXT = 1;

/** @hime5 nembrook.lanes.first */
const FIRST = 0;

/** @hime5 nembrook.lanes.cold */
const COLD = 0;
const isHeld = Drag.is("Held");
const isBlock = Selection.is("Block");
const isJoin = Selection.is("Join");

/** @hime5 nembrook.timeline.ui.lanes.block-button */
type BlockButton = HtmlElement<TimelineMessage, "button">;

const lit = ({ selection, seams }: Board, id: string): boolean =>
  Selection.match(selection, {
    Nothing: () => false,
    Block: (chosen) => chosen.id === id,
    Join: (chosen) =>
      pipe(
        seams,
        Arr.some((seam) => seam.id === chosen.id && [seam.before.id, seam.after.id].includes(id)),
      ),
  });

const carried = ({ model: { drag } }: Board, id: string): Option.Option<string> => {
  if (!isHeld(drag) || drag.id !== id || !drag.moved) {
    return Option.none();
  }
  const { bars, lanes } = stepsOf(drag);
  return Option.some(`translate(${bars * BAR_WIDTH}px, ${lanes * LANE_HEIGHT}px)`);
};

const Heat = ({ html }: Board, block: Block, song: Song): HtmlElement<TimelineMessage, "i"> => {
  const bars = pipe(
    Arr.range(FIRST, block.bars - NEXT),
    Arr.map((offset) =>
      html.b
        .key(String(offset))
        .style({ opacity: String(song.rank[block.srcBar + offset] ?? COLD) }),
    ),
  );
  return html.i.class("hb").children(bars);
};

const tracked = (button: BlockButton, held: boolean): BlockButton => {
  if (!held) {
    return button;
  }
  return button
    .on("pointermove", ({ x, y }) => TimelinePageMessage.MovedPointer({ x, y }))
    .on("pointerup", TimelinePageMessage.ReleasedPointer())
    .on("pointercancel", TimelinePageMessage.CancelledPointer());
};

const BlockMark = (board: Board, block: Block, song: Song): BlockButton => {
  const { html, model, selection } = board;
  const { id } = block;
  const moved = carried(board, id);
  const button = html.button
    .key(id)
    .class(
      "blk",
      block.layer > BASE_LAYER && "lay",
      lit(board, id) && "sel",
      Option.isSome(moved) && "drag",
    )
    .attrs({
      type: "button",
      "aria-pressed": `${isBlock(selection) && selection.id === id}`,
      "aria-label": `${song.title} 小節 ${block.at + NEXT} から ${block.bars} 小節`,
    })
    .style({
      gridColumn: `${block.at + NEXT} / span ${block.bars}`,
      transform: Option.getOrElse(moved, () => "none"),
    })
    .on(
      "pointerdown",
      ({ x, y, button: pressed }) =>
        TimelinePageMessage.PressedBlock({ id, x, y, button: pressed }),
      { capturePointer: true },
    )
    .on("click", ({ pointerType }) => TimelinePageMessage.ClickedBlock({ id, pointerType }))
    .children(html.span(song.title), Heat(board, block, song));
  return tracked(button, isHeld(model.drag) && model.drag.id === id);
};

const Placed = (board: Board, block: Block): Option.Option<BlockButton> =>
  pipe(
    board.library.lookup(block.song),
    Option.map((song) => BlockMark(board, block, song)),
  );

/** @stability experimental */
export const Lane = ({
  board,
  layer,
  columns,
}: Readonly<{ board: Board; layer: number; columns: string }>): HtmlElement<
  TimelineMessage,
  "div"
> => {
  const blocks = pipe(
    board.work.blocks,
    Arr.filter((block) => block.layer === layer),
    Arr.map((block) => Placed(board, block)),
    Arr.getSomes,
  );
  return board.html.div
    .key(`lane:${layer}`)
    .class("lane")
    .style({ gridTemplateColumns: columns })
    .children(blocks);
};

const titleOf = ({ library }: Board, key: string): string =>
  pipe(
    library.lookup(key),
    Option.map((song) => song.title),
    Option.getOrElse(() => key),
  );

const JoinMark = (board: Board, seam: Seam): HtmlElement<TimelineMessage, "button"> => {
  const { html, selection, work } = board;
  const chosen = isJoin(selection) && selection.id === seam.id;
  const noted = Str.isNonEmpty(noteOf({ joins: work.joins, id: seam.id }).memo);
  const label = `${titleOf(board, seam.before.song)} から ${titleOf(board, seam.after.song)} へのつなぎ`;
  return html.button
    .key(seam.id)
    .class("join", chosen && "sel", noted && "memo")
    .attrs({ type: "button", "aria-pressed": `${chosen}`, "aria-label": label })
    .style({ gridColumn: `${seam.at} / span 2` })
    .on("click", TimelinePageMessage.ClickedJoin({ id: seam.id }))
    .children(html.i());
};

/** @stability experimental */
export const JoinLane = ({
  board,
  columns,
}: Readonly<{ board: Board; columns: string }>): HtmlElement<TimelineMessage, "div"> => {
  const marks = pipe(
    board.seams,
    Arr.map((seam) => JoinMark(board, seam)),
  );
  return board.html.div.class("lane").style({ gridTemplateColumns: columns }).children(marks);
};
