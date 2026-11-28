import type { ReactNode } from "react";

import { SiteLogo } from "#/app/shell/site-logo.tsx";

export const HomeLink = (): ReactNode => (
  <a href="/" aria-label="トップへ">
    <SiteLogo />
  </a>
);
