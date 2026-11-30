import { ScrollChipRow } from "@r_masseater/masseater-utils/skerm";
import { Array, pipe } from "effect";
import type { ReactNode } from "react";

import { SEARCHABLE_KINDS } from "#/entities/asset/index.ts";

import { KindChip } from "./kind-chip.tsx";

const LABEL = "種類";

export const KindChips = (): ReactNode => (
  <ScrollChipRow label={LABEL}>
    {pipe(
      SEARCHABLE_KINDS,
      Array.map((kind) => (
        <li key={kind}>
          <KindChip kind={kind} />
        </li>
      )),
    )}
  </ScrollChipRow>
);
