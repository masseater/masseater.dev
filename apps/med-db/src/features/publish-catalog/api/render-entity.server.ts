import { Effect, Option } from "effect";

import { getPerson } from "#/entities/person/index.server.ts";
import { getSong } from "#/entities/song/index.server.ts";
import { getVideo } from "#/entities/video/index.server.ts";
import type { EntityKey, EntityKind } from "#/features/publish-catalog/model/entity-key.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";

import type { Published } from "./bucket.server.ts";
import { objectOf, renderPage } from "./render-page.server.ts";
import type { PageServer, RenderFailed } from "./render-page.server.ts";

export type Rendered = Readonly<{ objects: readonly Published[]; removed: readonly string[] }>;

const EXISTS: Readonly<
  Record<EntityKind, (id: number) => Effect.Effect<boolean, never, CatalogDb>>
> = {
  video: (id) => getVideo(id).pipe(Effect.map(Option.isSome)),
  song: (id) => getSong(id).pipe(Effect.map(Option.isSome)),
  person: (id) => getPerson(id).pipe(Effect.map(Option.isSome)),
};

const PAGE_DIRECTORY: Readonly<Record<EntityKind, string>> = {
  video: "videos",
  song: "songs",
  person: "people",
};

const pathOf = ({ kind, id }: EntityKey): string => `/${PAGE_DIRECTORY[kind]}/${id.toString()}`;

export const renderEntity =
  (web: PageServer) =>
  (key: EntityKey): Effect.Effect<Rendered, RenderFailed, CatalogDb> =>
    EXISTS[key.kind](key.id).pipe(
      Effect.flatMap((exists): Effect.Effect<Rendered, RenderFailed> => {
        const path = pathOf(key);
        if (exists) {
          return renderPage(web, path).pipe(
            Effect.map((page) => ({ objects: [page], removed: [] })),
          );
        }
        return Effect.succeed({ objects: [], removed: [objectOf(path)] });
      }),
      Effect.withSpan("publish.render.entity"),
    );
