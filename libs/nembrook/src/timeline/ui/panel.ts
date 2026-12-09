import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, pipe } from "effect";

import { pickedOf, Selection, crossingOf } from "#/timeline/model/index.ts";
import type { TimelineMessage } from "#/timeline/model/index.ts";

import { BlockInspector } from "./block-inspector.ts";
import type { Board } from "./board.ts";
import { JoinInspector } from "./join-inspector.ts";

/**
 * @stability experimental
 * @hime5 nembrook.timeline.ui.panel.shown
 */
export type Shown = Option.Option<HtmlElement<TimelineMessage, "section">>;

const blockPanel = (board: Board, id: string): Shown =>
  pipe(
    pickedOf({ desk: Option.some(board), id }),
    Option.map((picked) => BlockInspector({ board, picked })),
  );

const joinPanel = (board: Board, id: string): Shown =>
  pipe(
    crossingOf({ library: board.library, ...board.work, id }),
    Option.map((crossing) => JoinInspector({ board, crossing })),
  );

/** @stability experimental */
export const Panel = (board: Board): Shown =>
  Selection.match(board.selection, {
    Nothing: (): Shown => Option.none(),
    Block: ({ id }) => blockPanel(board, id),
    Join: ({ id }) => joinPanel(board, id),
  });
