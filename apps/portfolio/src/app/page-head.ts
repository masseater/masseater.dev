import { Match } from "effect";

import { collectionHead } from "#/features/collection/index.ts";
import { entryHead } from "#/features/entry/index.ts";
import { homeHead } from "#/features/home/index.ts";
import { projectsHead } from "#/features/projects/index.ts";
import { seikinIndexHead } from "#/features/seikin-index/index.ts";
import { techniqueHead } from "#/features/seikin-technique/index.ts";
import { notFoundHead } from "#/shared/lib/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";

import type { Resolved } from "./resolve.ts";

/** @stability experimental */
export const pageHeadOf = (resolved: Resolved): PageHead =>
  Match.value(resolved).pipe(
    Match.discriminatorsExhaustive("kind")({
      home: () => homeHead,
      projects: () => projectsHead,
      seikinIndex: () => seikinIndexHead,
      seikinTechnique: ({ technique }) => techniqueHead(technique),
      collection: ({ category }) => collectionHead(category),
      entry: ({ entry }) => entryHead(entry),
      missing: () => notFoundHead,
    }),
  );
