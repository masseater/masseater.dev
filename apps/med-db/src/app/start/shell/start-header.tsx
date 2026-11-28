import type { ReactNode } from "react";

import { HomeLink } from "./home-link.tsx";

export const StartHeader = (): ReactNode => (
  <header className="border-b">
    <div className="mx-auto max-w-6xl px-4 py-3">
      <HomeLink />
    </div>
  </header>
);
