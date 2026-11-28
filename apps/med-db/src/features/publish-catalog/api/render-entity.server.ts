import { Effect, Option } from "effect";
import type { Schema } from "effect";

import {
  PersonDetailJson,
  SongDetailJson,
  VideoDetailJson,
  personMeta,
  publishedData,
  songMeta,
  videoMeta,
} from "#/entities/catalog/index.ts";
import type { PageMeta } from "#/entities/catalog/index.ts";
import { getPerson } from "#/entities/person/index.server.ts";
import { getSong } from "#/entities/song/index.server.ts";
import { getVideo } from "#/entities/video/index.server.ts";
import type { PageSettings } from "#/features/publish-catalog/lib/page-html.ts";
import type { EntityKey, EntityKind } from "#/features/publish-catalog/model/entity-key.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";

import type { Published } from "./bucket.server.ts";
import { jsonObject, objectPath, pageObject } from "./published-object.server.ts";

export type Rendered = Readonly<{ objects: readonly Published[]; removed: readonly string[] }>;

type Detail<Data, Encoded> = Readonly<{
  schema: Schema.Codec<Data, Encoded>;
  found: Effect.Effect<Option.Option<Data>, never, CatalogDb>;
  url: string;
  page: string;
  describe: (data: Data) => PageMeta;
}>;

const detail =
  (settings: PageSettings) =>
  <Data, Encoded>({
    schema,
    found,
    url,
    page,
    describe,
  }: Detail<Data, Encoded>): Effect.Effect<Rendered, never, CatalogDb> =>
    found.pipe(
      Effect.flatMap(
        Option.match({
          onNone: (): Effect.Effect<Rendered> =>
            Effect.succeed({ objects: [], removed: [objectPath(url), page] }),
          onSome: (shown): Effect.Effect<Rendered> =>
            jsonObject({ schema, url })(shown).pipe(
              Effect.map((json) => ({
                objects: [json, pageObject(settings)(describe(shown))],
                removed: [],
              })),
            ),
        }),
      ),
    );

type Renderer = (
  settings: PageSettings,
) => (id: number) => Effect.Effect<Rendered, never, CatalogDb>;

const RENDERERS: Readonly<Record<EntityKind, Renderer>> = {
  video: (settings) => (id) =>
    detail(settings)({
      schema: VideoDetailJson,
      found: getVideo(id),
      url: publishedData.video(id),
      page: `videos/${id.toString()}`,
      describe: videoMeta,
    }),
  song: (settings) => (id) =>
    detail(settings)({
      schema: SongDetailJson,
      found: getSong(id),
      url: publishedData.song(id),
      page: `songs/${id.toString()}`,
      describe: songMeta,
    }),
  person: (settings) => (id) =>
    detail(settings)({
      schema: PersonDetailJson,
      found: getPerson(id),
      url: publishedData.person(id),
      page: `people/${id.toString()}`,
      describe: personMeta,
    }),
};

export const renderEntity =
  (settings: PageSettings) =>
  ({ kind, id }: EntityKey): Effect.Effect<Rendered, never, CatalogDb> =>
    RENDERERS[kind](settings)(id).pipe(Effect.withSpan("publish.render.entity"));
