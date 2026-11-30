import { ScrollChipRow } from "@r_masseater/masseater-utils/skerm";
import { getRouteApi } from "@tanstack/react-router";
import { Array, pipe } from "effect";
import type { ReactNode } from "react";

import { VIDEO_KINDS } from "#/entities/video/index.ts";

import { AllKindsLink } from "./all-kinds-link.tsx";
import { KindFilterLink } from "./kind-filter-link.tsx";

const route = getRouteApi("/videos/");

export const KindFilter = (): ReactNode => {
  const { kind: current } = route.useSearch();
  return (
    <ScrollChipRow label="種類">
      <li>
        <AllKindsLink
          selected={
            !pipe(
              VIDEO_KINDS,
              Array.some((kind) => kind === current),
            )
          }
        />
      </li>
      {pipe(
        VIDEO_KINDS,
        Array.map((kind) => (
          <li key={kind}>
            <KindFilterLink kind={kind} selected={kind === current} />
          </li>
        )),
      )}
    </ScrollChipRow>
  );
};
