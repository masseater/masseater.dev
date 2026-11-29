import { Option, String as Str, pipe } from "effect";

import { NembrookDef, barsOf, currentProject, loadedProjects } from "#/app/model/definition.ts";
import { NembrookMessage } from "#/app/model/messages.ts";
import { nembrookUpdates } from "#/app/model/updates.ts";
import { ExplorePage } from "#/pages/explore/index.ts";
import { ReleasePage } from "#/pages/release/index.ts";
import { SongsPage } from "#/pages/songs/index.ts";
import { Selection, TimelinePage } from "#/pages/timeline/index.ts";

import { Header, Tabs } from "./header.ts";

const nembrookView = NembrookDef.view((html, model) => {
  const projects = loadedProjects(html.queries);
  if (Option.isNone(projects)) {
    return html.div.class("frame").children();
  }
  const current = currentProject({ projects: html.queries.projects, id: model.project });
  const page = html.keepAlive(
    ({ model: latest, key }) => Str.endsWith(`:${latest.project}`)(key),
    (kept) =>
      pipe(
        current,
        Option.filter((project) => project.id === model.project),
        Option.map((project) => {
          const { id } = project;
          const props = { project };
          const pages = {
            songs: () => SongsPage(kept, { key: `songs:${id}`, props }),
            explore: () =>
              ExplorePage(kept, {
                key: `explore:${id}`,
                props,
                onEmit: { Placed: ({ block }) => NembrookMessage.PlacedCandidate({ block }) },
              }),
            timeline: () =>
              TimelinePage(kept, {
                key: `timeline:${id}`,
                props: { project, selection: model.selection },
                onEmit: { Selected: (selected) => NembrookMessage.SelectedTimeline(selected) },
              }),
            release: () => ReleasePage(kept, { key: `release:${id}`, props }),
          } as const;
          return pages[model.tab]();
        }),
        Option.toArray,
      ),
  );
  const top = { html, model, projects: projects.value, current, bars: barsOf(html.queries) };
  return html.div
    .class("frame")
    .children(Header(top), Option.isSome(current) && Tabs({ html, tab: model.tab }), page);
});

/** @stability experimental */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- Effect UI components are called as (html, options)
export const NembrookNoDeps = NembrookDef.make({
  init: () => ({
    tab: "timeline",
    project: "",
    creating: false,
    name: "",
    typingBpm: false,
    bpm: "",
    selection: Selection.Nothing(),
  }),
  update: nembrookUpdates,
  view: nembrookView,
});
