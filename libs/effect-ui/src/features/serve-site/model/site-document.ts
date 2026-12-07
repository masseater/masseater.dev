import type { HtmlServer } from "@effect/ui/html";
import { document } from "virtual:@effect/ui/document";

/** @stability experimental */
export const siteDocument = <Model>(page: HtmlServer.Rendered<Model>): string => document(page);
