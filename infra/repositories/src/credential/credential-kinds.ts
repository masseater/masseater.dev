import { Array as Arr, Effect, Record as Rec, Schema, String as Str, pipe } from "effect";
import type { Option } from "effect";

/** @hime5 repositories.credential-kinds.kinds */
const KINDS = ["cloudflare", "github", "npm", "atproto", "shared", "secrets"] as const;

/** @hime5 repositories.credential-kinds.only */
const ONLY = "only";

/** @hime5 repositories.credential-kinds.separator */
const SEPARATOR = ",";

export type Kind = (typeof KINDS)[number];

/** @hime5 repositories.credential-kinds.issued */
export type Issued = Readonly<Record<string, string | Readonly<Record<string, string>>>>;

export type Issuance<Failure, Context> = Readonly<{
  kinds: readonly Kind[];
  issuers: Readonly<Record<Kind, Effect.Effect<Option.Option<Issued>, Failure, Context>>>;
}>;

const taggedError = Schema.TaggedError;

class UnknownKind extends taggedError<UnknownKind, { readonly brand: unique symbol }>()(
  "UnknownKind",
  { names: Schema.Array(Schema.String) },
) {}

const isKnown = (name: string): boolean => Arr.contains(KINDS, name);

const narrowed = (names: readonly string[]): Effect.Effect<readonly Kind[], UnknownKind> => {
  const unknown = pipe(
    names,
    Arr.filter((name) => !isKnown(name)),
  );
  if (Arr.isReadonlyArrayNonEmpty(unknown)) {
    return Effect.fail(UnknownKind.make({ names: unknown }));
  }
  return Effect.succeed(
    pipe(
      KINDS,
      Arr.filter((kind) => Arr.contains(names, kind)),
    ),
  );
};

export const selectKinds = (
  query: Readonly<Pick<URLSearchParams, "getAll">>,
): Effect.Effect<readonly Kind[], UnknownKind> => {
  const names = pipe(query.getAll(ONLY), Arr.flatMap(Str.split(SEPARATOR)));
  if (Arr.isReadonlyArrayNonEmpty(names)) {
    return narrowed(names);
  }
  return Effect.succeed(KINDS);
};

const merged = (issued: readonly Option.Option<Issued>[]): Issued =>
  pipe(Arr.getSomes(issued), Arr.flatMap(Rec.toEntries), Rec.fromEntries);

export const issueKinds = <Failure, Context>({
  kinds,
  issuers,
}: Issuance<Failure, Context>): Effect.Effect<Issued, Failure, Context> =>
  pipe(
    kinds,
    (items) => Effect.forEach(items, (kind) => issuers[kind], { concurrency: 1 }),
    Effect.map(merged),
  );

export type { UnknownKind };
