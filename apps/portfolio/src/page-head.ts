import { Match } from "effect";

import { collectionHead } from "#/collection/index.ts";
import { entryHead } from "#/entry-page/index.ts";
import { homeHead } from "#/home/index.ts";
import { projectsHead } from "#/projects/index.ts";
import { seikinIndexHead } from "#/seikin-index/index.ts";
import { techniqueHead } from "#/seikin-technique/index.ts";
import { notFoundHead } from "#/seo.ts";
import type { PageHead } from "#/seo.ts";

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
