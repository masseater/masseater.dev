import { Fullscreen } from "@masseater.dev/plover/ui";
import { Option, Predicate, Schema } from "effect";
import { Command, Component, Router } from "effect/ui";
import { Html } from "effect/ui/html";

import { AppRoute, MosaicRoute } from "#/config/index.ts";
import { LoadTiles, LoadVisit, ViewerRequest } from "#/mosaic/index.ts";

import { DataLayer, MosaicHeading, mosaicBody } from "./mosaic-body.ts";
import { MosaicCredit } from "./mosaic-credit.ts";
import { MosaicMessage, ViewerStatus } from "./mosaic-message.ts";
import { chunkPaths, tileListPaths } from "./mosaic-state.ts";
import { NewSeed } from "./new-seed.ts";

/** @hime5 mosaic.mosaic-page.next */
const NEXT = 1;

/** @hime5 mosaic.mosaic-page.first */
const FIRST = 0;

const MosaicPageNoDeps = Html.component({
  name: "MosaicPage",
  props: Schema.Struct({ route: MosaicRoute }),
  model: Schema.Struct({
    status: ViewerStatus,
    selection: Schema.Option(Schema.Int),
    arrived: Schema.Boolean,
    search: Schema.String,
    request: Schema.Option(ViewerRequest),
    requests: Schema.Int,
    restored: Schema.Int,
  }),
  message: MosaicMessage,
  queries: {
    visit: {
      queryMany: LoadVisit,
      args: ({ props }) =>
        Option.fromUndefinedOr(props.route.search.seed).pipe(
          Option.map((seed) => ({
            slug: props.route.params.slug,
            seed,
          })),
          Option.toArray,
        ),
    },
    tiles: {
      queryMany: LoadTiles,
      args: ({ model, queries }) => tileListPaths({ visits: queries.visit, search: model.search }),
    },
    chunk: {
      queryMany: LoadTiles,
      args: ({ model, queries }) =>
        chunkPaths({ visits: queries.visit, selection: model.selection }),
    },
  },
}).make({
  init: (step) => {
    const started = step.set({
      status: ViewerStatus.enums.empty,
      selection: Option.none(),
      arrived: false,
      search: "",
      request: Option.none(),
      requests: FIRST,
      restored: FIRST,
    });
    if (Predicate.isUndefined(step.props.route.search.seed)) {
      return started.run(NewSeed.make());
    }
    return started;
  },
  update: {
    GotSeed: (step, { seed }) =>
      step.run(Router.patchSearch(AppRoute, step.props.route, { seed }).pipe(Command.asNoop)),
    Viewed: (step, { status, selection, arrived }) =>
      step.evolve({ status: () => status, selection: () => selection, arrived: () => arrived }),
    Restored: (step) => step.evolve({ restored: (restored) => restored + NEXT }),
    Searched: (step, { query }) => step.evolve({ search: () => query }),
    ChoseHit: (step, { tile }) =>
      step.evolve({
        search: () => "",
        requests: (requests) => requests + NEXT,
        request: () => Option.some(ViewerRequest.Focus({ id: step.model.requests + NEXT, tile })),
      }),
    ClosedTile: (step) =>
      step.evolve({
        requests: (requests) => requests + NEXT,
        request: () => Option.some(ViewerRequest.Deselect({ id: step.model.requests + NEXT })),
      }),
  },
  view: (html, model) => {
    const heading = MosaicHeading(html, html.props.route.params.slug);
    return Fullscreen(html.main).children(
      heading,
      mosaicBody({ html, model, queries: html.queries }),
      MosaicCredit({
        html,
        slug: html.props.route.params.slug,
        seed: Option.fromUndefinedOr(html.props.route.search.seed),
      }),
    );
  },
});

/** @stability experimental */
export const MosaicPage = MosaicPageNoDeps.pipe(Component.provide(DataLayer, { server: false }));
