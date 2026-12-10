import { Effect, Option, Schema, String as Str, pipe } from "effect";
import type { Plugin } from "vite-plus";

import { catalogOf } from "./catalog-markdown.ts";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 portfolio.technique-catalog.query */
const QUERY = "?technique-catalog";

/** @hime5 portfolio.technique-catalog.prefix */
const PREFIX = "\0technique-catalog:";

/** @hime5 portfolio.seikin.technique-catalog.resolve */
type Resolve = (source: string) => Promise<Readonly<{ id: string }> | null>;

/** @hime5 portfolio.seikin.technique-catalog.read */
type Read = (path: string) => Promise<Uint8Array>;

const resolveCatalog = (resolve: Resolve, source: string): Promise<string | undefined> =>
  Effect.runPromise(
    Effect.promise(() => resolve(Str.replace(QUERY, "")(source))).pipe(
      Effect.map((resolved) =>
        pipe(
          Option.fromNullishOr(resolved),
          Option.map(({ id }) => `${PREFIX}${id}`),
          Option.getOrUndefined,
        ),
      ),
    ),
  );

const loadCatalog = (read: Read, path: string): Promise<string> =>
  Effect.runPromise(
    Effect.promise(() => read(path)).pipe(
      Effect.map((bytes) => catalogOf(new TextDecoder().decode(bytes))),
      Effect.flatMap(encodeJson),
      Effect.map((json) => `export default ${json};`),
    ),
  );

export const techniqueCatalog = (): Plugin => ({
  name: "technique-catalog",
  enforce: "pre",
  resolveId(source, importer): Promise<string | undefined> | undefined {
    return pipe(
      Option.liftPredicate(source, Str.endsWith(QUERY)),
      Option.map((found) =>
        resolveCatalog((file) => this.resolve(file, importer, { skipSelf: true }), found),
      ),
      Option.getOrUndefined,
    );
  },
  load(id): Promise<string> | undefined {
    const { fs } = this;
    return pipe(
      Option.liftPredicate(id, Str.startsWith(PREFIX)),
      Option.map((resolved) => Str.replace(PREFIX, "")(resolved)),
      Option.map((path) => {
        this.addWatchFile(path);
        return loadCatalog((file) => fs.readFile(file), path);
      }),
      Option.getOrUndefined,
    );
  },
});
