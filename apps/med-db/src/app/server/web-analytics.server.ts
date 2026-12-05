import { beaconHtml } from "@r_masseater/masseater-utils/ui/web-analytics";

import { CF_BEACON_TOKEN } from "#/shared/config/index.ts";

export const injectBeacon = (response: Response): Response =>
  new HTMLRewriter()
    .on("head", {
      element: (head) => {
        head.append(beaconHtml(CF_BEACON_TOKEN), { html: true });
      },
    })
    .transform(response);
