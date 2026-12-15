import { WavyLink } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { site } from "#/config/index.ts";

/** @stability experimental */
export const SiteLogo = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  WavyLink(html, { text: site.name, href: "/" });
