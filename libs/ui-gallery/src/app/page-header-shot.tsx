import type { ReactNode } from "react";

import { BarHeader } from "./bar-header.tsx";
import { Labeled } from "./labeled.tsx";
import { Shot } from "./shot.tsx";
import { StackedHeader } from "./stacked-header.tsx";

export const PageHeaderShot = (): ReactNode => (
  <Shot width="w-180">
    <Labeled name='layout="stacked"'>
      <StackedHeader />
    </Labeled>
    <Labeled name='layout="bar"'>
      <BarHeader />
    </Labeled>
  </Shot>
);
