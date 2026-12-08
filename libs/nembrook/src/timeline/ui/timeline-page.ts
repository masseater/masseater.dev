import { Option, pipe } from "effect";

import { deskOf, playbackOf } from "#/desk/index.ts";
import {
  blockUpdates,
  TimelinePageDef,
  dragUpdates,
  Drag,
  seamUpdates,
  transportUpdates,
} from "#/timeline/model/index.ts";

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
export const TimelinePage = TimelinePageDef.make({
  init: () => ({
    from: 0,
    drag: Drag.Idle(),
    memoFor: "",
    memo: "",
    building: false,
    note: "",
    problems: [],
    roll: [],
  }),
  update: { ...blockUpdates, ...dragUpdates, ...seamUpdates, ...transportUpdates },
  view: timelineView,
});
