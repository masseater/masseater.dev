import { Match } from "effect";

import { collectionHead } from "#/pages/collection/index.ts";
import { entryHead } from "#/pages/entry/index.ts";
import { homeHead } from "#/pages/home/index.ts";
import { projectsHead } from "#/pages/projects/index.ts";
import { seikinIndexHead } from "#/pages/seikin-index/index.ts";
import { techniqueHead } from "#/pages/seikin-technique/index.ts";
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
