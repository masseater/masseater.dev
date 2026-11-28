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
    meta: [
      { charSet: "utf8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: site.name },
      { name: "description", content: site.description },
      { name: "color-scheme", content: "light" },
      NOINDEX,
      { property: "og:site_name", content: site.name },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
    ],
    scripts: beaconScripts(import.meta.env["VITE_CF_BEACON_TOKEN"]),
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
});
