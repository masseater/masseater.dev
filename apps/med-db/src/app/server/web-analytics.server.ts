import { beaconHtml } from "@r_masseater/masseater-utils/ui/web-analytics";
import { env } from "cloudflare:workers";

export const injectBeacon = (response: Response): Response =>
  new HTMLRewriter()
    .on("head", {
      element: (head) => {
        head.append(beaconHtml(env.CF_BEACON_TOKEN), { html: true });
      },
    })
    .transform(response);
