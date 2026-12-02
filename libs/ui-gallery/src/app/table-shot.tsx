import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

import { Labeled } from "./labeled.tsx";
import { SampleTable } from "./sample-table.tsx";
import { Shot } from "./shot.tsx";

const VARIANTS = ["plain", "tinted", "ruled", "compact"] as const;

export const TableShot = (): ReactNode => (
  <Shot width="w-160">
    {pipe(
      VARIANTS,
      Arr.map((variant) => (
        <Labeled key={variant} name={`variant="${variant}"`}>
          <SampleTable variant={variant} />
        </Labeled>
      )),
    )}
  </Shot>
);
