import type { HtmlServer } from "@effect/ui/html";
import { beaconHtml } from "@r_masseater/masseater-utils/ui/web-analytics";
import { document } from "virtual:@effect/ui/document";

const WEB_ANALYTICS = beaconHtml(import.meta.env["VITE_CF_BEACON_TOKEN"]);

/** @stability experimental */
export const siteDocument = <Model>(page: HtmlServer.Rendered<Model>): string =>
  document({ ...page, head: `${page.head}${WEB_ANALYTICS}` });
