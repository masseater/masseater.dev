import { Option, pipe } from "effect";

import { blockUpdates } from "#/pages/timeline/model/block-updates.ts";
import { TimelinePageDef } from "#/pages/timeline/model/definition.ts";
import { dragUpdates } from "#/pages/timeline/model/drag-updates.ts";
import { Drag } from "#/pages/timeline/model/messages.ts";
import { seamUpdates } from "#/pages/timeline/model/seam-updates.ts";
import { transportUpdates } from "#/pages/timeline/model/transport-updates.ts";
import { deskOf, playbackOf } from "#/widgets/desk/index.ts";

import { TimelineScreen } from "./screen.ts";

const timelineView = TimelinePageDef.view((html, model) => {
  const playback = playbackOf(html.queries);
  const { project, selection } = html.props;
  const screen = pipe(
    deskOf(html.queries),
    Option.map(({ library, work }) =>
      TimelineScreen({ html, library, work, project, model, selection, playback }),
    ),
  );
  return Option.getOrElse(screen, () => html.main());
});

/** @stability experimental */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- Effect UI components are called as (html, options)
export const TimelinePage = TimelinePageDef.make({
  init: () => ({ from: 0, drag: Drag.Idle(), memoFor: "", memo: "" }),
  update: { ...blockUpdates, ...dragUpdates, ...seamUpdates, ...transportUpdates },
  view: timelineView,
});
