import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { PageLink } from "#/ui/index.ts";

/** @stability experimental */
export const ExtractLinks = <Msg>(html: Html.H<Msg>): readonly HtmlElement<Msg, "a">[] => [
  PageLink({ html, route: AppRoute.Measurements() }).children(messages.text("measurements")),
  PageLink({ html, route: AppRoute.OcrEngines() }).children(messages.text("ocrEngines")),
];
