import type { ReactNode } from "react";

import { BaseLinks } from "./base-links.tsx";
import { BaseStage } from "./base-stage.tsx";

export const HomePage = (): ReactNode => (
  <main className="relative h-dvh overflow-hidden">
    <BaseStage />
    <BaseLinks />
  </main>
);
