import { ogImageMeta } from "@masseater.dev/og-card/head";
import { rootHeadOf } from "@masseater.dev/start-shell/page-head";
import { beaconScripts } from "@masseater.dev/ui/web-analytics";
import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";

import { RootDocument } from "#/app/shell/root-document.tsx";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { site } from "#/shared/config/index.ts";
import { NOINDEX } from "#/shared/lib/index.ts";

import appCss from "#/app/styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    ...rootHeadOf({
      name: site.name,
      description: site.description,
      stylesheet: appCss,
      extra: [
        { name: "color-scheme", content: "light" },
        NOINDEX,
        ...ogImageMeta({ siteUrl: site.url, alt: site.name }),
      ],
    }),
    scripts: beaconScripts(import.meta.env["VITE_CF_BEACON_TOKEN"]),
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
});
