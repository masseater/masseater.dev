import type { Html } from "@effect/ui/html";
import { WavyName } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { site } from "#/shared/config/index.ts";

/** @stability experimental */
export const SiteLogo = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  WavyName({ html, name: site.name, href: "/", className: "text-xl sm:text-3xl" });
