import { Array as Arr, Option, Record as Rec, Schema, String as Str, pipe } from "effect";

const Shipped = Schema.Array(Schema.Unknown);

const ComponentEntry = Schema.Struct({
  queries: Schema.optional(Schema.Record(Schema.String, Shipped)),
});

const decodeComponent = Schema.decodeUnknownOption(ComponentEntry);

const decodeDeferred = Schema.decodeUnknownOption(Schema.Array(Schema.String));

/** What the server render left to the client, read from the state it shipped. */
export interface SsrReport {
  readonly deferredQueries: readonly string[];
  readonly deferredLayers: readonly string[];
  readonly static: boolean;
}

const unanswered = ([path, entry]: readonly [string, unknown]): readonly string[] =>
  pipe(
    decodeComponent(entry),
    Option.flatMap(({ queries }) => Option.fromUndefinedOr(queries)),
    Option.map((queries) =>
      pipe(
        Rec.toEntries(queries),
        Arr.filter(([, shipped]) => Arr.isReadonlyArrayEmpty(shipped)),
        Arr.map(([field]) => `${path}.${field}`),
      ),
    ),
    Option.getOrElse((): readonly string[] => []),
  );

/**
 * Reads the hydration state for what the server render did not finish within its budget: a query
 * field the server left empty, and a component whose Layer the server skipped. A page that pops in
 * content after load shows up here.
 *
 * @internal
 */
export const ssrReport = (state: Readonly<Record<string, unknown>>): SsrReport => ({
  deferredQueries: pipe(
    Rec.toEntries(state),
    Arr.filter(([key]) => pipe(key, Str.startsWith("/"))),
    Arr.flatMap(unanswered),
  ),
  deferredLayers: pipe(
    decodeDeferred(state["~deferred"]),
    Option.getOrElse((): readonly string[] => []),
  ),
  static: state["~static"] === true,
});
