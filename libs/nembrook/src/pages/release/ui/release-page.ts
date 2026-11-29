import { Html } from "@effect/ui/html";
import { Array as Arr, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { openRequest } from "#/entities/project/index.ts";
import { Asked, SendRequest } from "#/features/ask-claude/index.ts";
import { TogglePlayback, fileClips } from "#/features/preview-audio/index.ts";
import {
  RELEASE,
  ReleasePageMessage,
  ReleasePageModel,
  ReleasePageProps,
  releasePlayId,
} from "#/pages/release/model/messages.ts";
import { inspected, newestFirst, requestText } from "#/pages/release/model/releases.ts";
import { deskOf, deskQueries, playbackOf } from "#/widgets/desk/index.ts";

import { Checks, ReleaseTable } from "./release-table.ts";

const ASK = "LUNA に組んで検査する";

const ReleasePageDef = Html.component({
  name: "ReleasePage",
  props: ReleasePageProps,
  model: ReleasePageModel,
  message: ReleasePageMessage,
  queries: deskQueries,
});

const clickedAskRelease = ReleasePageDef.update("ClickedAskRelease", (step) => {
  const loaded = deskOf(step.queries);
  if (Option.isNone(loaded)) {
    return step.model;
  }
  const { library, work } = loaded.value;
  const { project } = step.props;
  const text = requestText({ project, blocks: work.blocks, library });
  return step.run(SendRequest.make({ project: project.id, kind: RELEASE, text }));
});

const clickedPlayRelease = ReleasePageDef.update("ClickedPlayRelease", (step, { id }) => {
  const release = pipe(
    AsyncResult.value(step.queries.work),
    Option.flatMap((work) => Arr.findFirst(work.releases, (candidate) => candidate.id === id)),
  );
  if (Option.isNone(release)) {
    return step.model;
  }
  const clips = fileClips(release.value.audio);
  return step.run(TogglePlayback.make({ id: releasePlayId(id), clips }));
});

const releaseView = ReleasePageDef.view((html, model) => {
  const playback = playbackOf(html.queries);
  const work = AsyncResult.value(html.queries.work);
  if (Option.isNone(work)) {
    return html.main();
  }
  const releases = newestFirst(work.value.releases);
  const shown = inspected({ releases, selected: model.selected });
  const ask = html.button
    .class("btn pri")
    .attr("type", "button")
    .on("click", ReleasePageMessage.ClickedAskRelease())
    .children(ASK);
  const asked = pipe(
    openRequest({ requests: work.value.requests, kind: RELEASE, ref: Option.none() }),
    Option.match({ onNone: () => ask, onSome: (request) => Asked({ html, request }) }),
  );
  return html.main(
    html.h1.class("sr").children("リリース"),
    html.div.class("row between").attr("data-ask", RELEASE).children(html.span(), asked),
    ReleaseTable({ html, playback, releases, shown }),
    pipe(
      shown,
      Option.map((release) => Checks({ html, release })),
      Option.toArray,
    ),
  );
});

/** @stability experimental */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- Effect UI components are called as (html, options)
export const ReleasePage = ReleasePageDef.make({
  init: () => ({ selected: "" }),
  update: {
    ClickedAskRelease: clickedAskRelease,
    ClickedVersion: (step, { id }) => step.evolve({ selected: id }),
    ClickedPlayRelease: clickedPlayRelease,
  },
  view: releaseView,
});
