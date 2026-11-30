import { Match, Option } from "effect";

import { categoryOf, entryOf } from "#/entities/entry/index.ts";
import type { Category, Entry } from "#/entities/entry/index.ts";
import { techniqueOf } from "#/entities/technique/index.ts";
import type { Technique } from "#/entities/technique/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteValue, Section } from "#/shared/config/index.ts";

/** @stability experimental */
export type Resolved =
  | Readonly<{ kind: "home" }>
  | Readonly<{ kind: "projects"; tag: Option.Option<string> }>
  | Readonly<{ kind: "seikinIndex" }>
  | Readonly<{ kind: "seikinTechnique"; technique: Technique }>
  | Readonly<{ kind: "collection"; category: Category; tag: Option.Option<string> }>
  | Readonly<{ kind: "entry"; entry: Entry }>
  | Readonly<{ kind: "missing" }>;

/** @stability experimental */
export type SitePage = Exclude<Resolved, Readonly<{ kind: "home" }>>;

const MISSING: Resolved = { kind: "missing" };

const found = <Value>(value: Option.Option<Value>, make: (found: Value) => Resolved): Resolved =>
  Option.match(value, { onNone: () => MISSING, onSome: make });

/** @stability experimental */
export const resolve = (route: AppRouteValue): Resolved =>
  AppRoute.match(route, {
    Home: (): Resolved => ({ kind: "home" }),
    Projects: ({ search }): Resolved => ({
      kind: "projects",
      tag: Option.fromUndefinedOr(search.tag),
    }),
    SeikinIndex: (): Resolved => ({ kind: "seikinIndex" }),
    SeikinTechnique: ({ params }) =>
      found(techniqueOf(params.slug), (technique) => ({ kind: "seikinTechnique", technique })),
    Collection: ({ params, search }) =>
      found(categoryOf(params.category), (category) => ({
        kind: "collection",
        category,
        tag: Option.fromUndefinedOr(search.tag),
      })),
    Entry: ({ params }) => found(entryOf(params), (entry) => ({ kind: "entry", entry })),
    NotFound: () => MISSING,
    Unknown: () => MISSING,
  });

/** @stability experimental */
export const sectionOf = (page: SitePage): Option.Option<Section> =>
  Match.value(page).pipe(
    Match.discriminatorsExhaustive("kind")({
      projects: () => Option.some<Section>("projects"),
      seikinIndex: () => Option.none<Section>(),
      seikinTechnique: () => Option.none<Section>(),
      collection: ({ category }) => Option.some<Section>(category),
      entry: ({ entry }) => Option.some<Section>(entry.category),
      missing: () => Option.none<Section>(),
    }),
  );

/** @stability experimental */
export const isMissing = (resolved: Resolved): boolean => resolved.kind === "missing";
