import { Array as Arr, Equal, Option, Record, Schema, pipe } from "effect";
import { applyEdits, modify, parse } from "jsonc-parser";
import type { FormattingOptions } from "jsonc-parser";

/** @hime5 repositories.tailnet-policy.grant */
export type Grant = Readonly<{
  src: readonly string[];
  dst: readonly string[];
  ip: readonly string[];
}>;

export type Access = Pick<Grant, "src" | "ip">;

/** @hime5 repositories.tailnet-policy.policy-entries */
export type PolicyEntries = Readonly<{
  tagOwners: Readonly<Record<string, readonly string[]>>;
  grants: readonly Grant[];
}>;

/** @hime5 repositories.tailnet-policy.parsed-policy */
const ParsedPolicy = Schema.Struct({
  tagOwners: Schema.optional(Schema.Record(Schema.String, Schema.Unknown)),
  grants: Schema.Unknown.pipe(Schema.Array, Schema.optional),
});

/** @hime5 repositories.tailnet-policy.parsed-grant */
const ParsedGrant = Schema.Struct({
  src: Schema.Array(Schema.String),
  dst: Schema.Array(Schema.String),
  ip: Schema.Array(Schema.String),
});

/** @hime5 repositories.tailnet-policy.edit */
type Edit = Readonly<{ path: readonly (string | number)[]; value?: unknown; insert?: boolean }>;

/** @hime5 repositories.tailnet-policy.formatting */
const FORMATTING: FormattingOptions = { insertSpaces: true, tabSize: 2, eol: "\n" };

/** @hime5 repositories.tailnet-policy.parse-options */
const PARSE_OPTIONS = { allowTrailingComma: true, disallowComments: false };

const decodePolicy = Schema.decodeUnknownOption(ParsedPolicy);

const parsed = (body: string): typeof ParsedPolicy.Type =>
  Option.getOrElse(decodePolicy(parse(body, [], PARSE_OPTIONS)), () => ({}));

const tagOwnerOf = (body: string, tag: string): Option.Option<unknown> =>
  pipe(
    Option.fromNullishOr(parsed(body).tagOwners),
    Option.flatMap((owners) => Record.get(owners, tag)),
  );

const grantsOf = (body: string): Option.Option<readonly unknown[]> =>
  Option.fromNullishOr(parsed(body).grants);

const decodeGrant = Schema.decodeUnknownOption(ParsedGrant);

export const grantFor =
  ({ src, ip }: Access) =>
  (body: string): Option.Option<Grant> =>
    pipe(
      grantsOf(body),
      Option.flatMap(
        Arr.findFirst((present) =>
          pipe(
            decodeGrant(present),
            Option.filter((grant) => Equal.equals(grant.src, src) && Equal.equals(grant.ip, ip)),
          ),
        ),
      ),
    );

const edited =
  ({ path, value, insert = false }: Edit) =>
  (body: string): string =>
    applyEdits(
      body,
      modify(body, [...path], value, { formattingOptions: FORMATTING, isArrayInsertion: insert }),
    );

const withTagOwners =
  (entries: PolicyEntries) =>
  (body: string): string =>
    Arr.reduce(Record.toEntries(entries.tagOwners), body, (current, [tag, owners]) => {
      if (Option.exists(tagOwnerOf(current, tag), (present) => Equal.equals(present, owners))) {
        return current;
      }
      return edited({ path: ["tagOwners", tag], value: owners })(current);
    });

const withGrant =
  (grant: Grant) =>
  (current: string): string =>
    Option.match(grantsOf(current), {
      onNone: () => edited({ path: ["grants"], value: [grant] })(current),
      onSome: (existing) => {
        if (
          pipe(
            existing,
            Arr.some((present) => Equal.equals(present, grant)),
          )
        ) {
          return current;
        }
        return edited({ path: ["grants", existing.length], value: grant, insert: true })(current);
      },
    });

const withGrants =
  (entries: PolicyEntries) =>
  (body: string): string =>
    Arr.reduce(entries.grants, body, (current, grant) => withGrant(grant)(current));

export const ensureEntries =
  (entries: PolicyEntries) =>
  (body: string): string =>
    pipe(body, withTagOwners(entries), withGrants(entries));

const withoutGrant =
  (grant: Grant) =>
  (current: string): string =>
    pipe(
      grantsOf(current),
      Option.flatMap(Arr.findFirstIndex((present) => Equal.equals(present, grant))),
      Option.match({
        onNone: () => current,
        onSome: (index) => edited({ path: ["grants", index] })(current),
      }),
    );

const withoutGrants =
  (entries: PolicyEntries) =>
  (body: string): string =>
    Arr.reduce(entries.grants, body, (current, grant) => withoutGrant(grant)(current));

const withoutTagOwners =
  (entries: PolicyEntries) =>
  (body: string): string =>
    Arr.reduce(Record.keys(entries.tagOwners), body, (current, tag) => {
      if (Option.isNone(tagOwnerOf(current, tag))) {
        return current;
      }
      return edited({ path: ["tagOwners", tag] })(current);
    });

export const removeEntries =
  (entries: PolicyEntries) =>
  (body: string): string =>
    pipe(body, withoutGrants(entries), withoutTagOwners(entries));

export const replaceEntries =
  (previous: PolicyEntries) =>
  (next: PolicyEntries) =>
  (body: string): string =>
    pipe(body, removeEntries(previous), ensureEntries(next));
