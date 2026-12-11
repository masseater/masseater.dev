import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import { DEFAULT_REF } from "#/request/index.ts";
import type { StartRequest } from "#/request/index.ts";

import { INSTALLED_PREFIX, WANTED_PREFIX } from "./guest-scripts.ts";
import type { Deploy } from "./guest-scripts.ts";

/** @hime5 sts2-mcp.start-plan.installed */
const Installed = Schema.Struct({ sha: Schema.String, mods: Schema.Array(Schema.String) });

/** @hime5 sts2-mcp.start-plan.inspection */
export type Inspection = Readonly<{
  wanted: Option.Option<string>;
  installed: Option.Option<typeof Installed.Type>;
}>;

/** @hime5 sts2-mcp.start-plan.no-mods */
const NO_MODS: readonly string[] = [];

const valueOf =
  (prefix: string) =>
  (output: string): Option.Option<string> =>
    pipe(
      Arr.fromIterable(Str.linesIterator(output)),
      Arr.findFirst(Str.startsWith(prefix)),
      Option.map((line) => Str.trim(Str.slice(prefix.length)(line))),
      Option.filter(Str.isNonEmpty),
    );

export const inspectionOf = (output: string): Inspection => ({
  wanted: valueOf(WANTED_PREFIX)(output),
  installed: pipe(
    valueOf(INSTALLED_PREFIX)(output),
    Option.flatMap((json) => Schema.decodeOption(Schema.fromJsonString(Installed))(json)),
  ),
});

const sameMods = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length &&
  pipe(
    left,
    Arr.every((name) => Arr.contains(right, name)),
  );

/** @hime5 sts2-mcp.start-plan.starting */
export type Starting = Readonly<{ request: StartRequest; inspection: Inspection }>;

const refDiffers = ({ request, inspection }: Starting): boolean =>
  pipe(
    Option.all({ ref: Option.fromNullishOr(request.ref), installed: inspection.installed }),
    Option.match({
      onNone: () => false,
      onSome: ({ installed }) => !Option.contains(inspection.wanted, installed.sha),
    }),
  );

const modsDiffer = ({ request, inspection }: Starting): boolean =>
  pipe(
    Option.all({ mods: Option.fromNullishOr(request.mods), installed: inspection.installed }),
    Option.match({
      onNone: () => false,
      onSome: ({ mods, installed }) => !sameMods(mods, installed.mods),
    }),
  );

const installedMods = ({ installed }: Inspection): readonly string[] =>
  pipe(installed, Option.match({ onNone: () => NO_MODS, onSome: ({ mods }) => mods }));

const installedRef = ({ installed }: Inspection): string =>
  pipe(installed, Option.match({ onNone: () => DEFAULT_REF, onSome: ({ sha }) => sha }));

export const launchMods = ({ request, inspection }: Starting): readonly string[] =>
  request.mods ?? installedMods(inspection);

const needsBuild = (starting: Starting): boolean =>
  Option.isNone(starting.inspection.installed) || refDiffers(starting) || modsDiffer(starting);

export const deployPlan = (starting: Starting): Option.Option<Deploy> =>
  Option.liftPredicate(
    {
      ref: starting.request.ref ?? installedRef(starting.inspection),
      mods: launchMods(starting),
    },
    () => needsBuild(starting),
  );
