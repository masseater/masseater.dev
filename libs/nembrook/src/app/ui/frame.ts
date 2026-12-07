import { Option, pipe } from "effect";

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
  const page = pipe(
    current,
    Option.filter((project) => project.id === model.project),
    Option.map((project) => {
      const { id } = project;
      const props = { project };
      const pages = {
        songs: () => SongsPage(html, { key: `songs:${id}`, props }),
        explore: () =>
          ExplorePage(html, {
            key: `explore:${id}`,
            props,
            onEmit: { Placed: ({ block }) => NembrookMessage.PlacedCandidate({ block }) },
          }),
        timeline: () =>
          TimelinePage(html, {
            key: `timeline:${id}`,
            props: { project, selection: model.selection },
            onEmit: { Selected: (selected) => NembrookMessage.SelectedTimeline(selected) },
          }),
        release: () => ReleasePage(html, { key: `release:${id}`, props }),
      } as const;
      return pages[model.tab]();
    }),
    Option.toArray,
  );
  const top = { html, model, projects: projects.value, current, bars: barsOf(html.queries) };
  return html.div
    .class("frame")
    .children(Header(top), Option.isSome(current) && Tabs({ html, tab: model.tab }), page);
});

/** @stability experimental */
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
