import { Heading, Link, Page, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute, messages } from "#/config/index.ts";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> => {
  const home = Link(html, { href: AppRoute.print(AppRoute.Leaderboard()), tone: Tone.primary });
  return Page(html.main, { width: "md", gap: "md", padding: "lg" }).children(
    Heading(html, { level: 1 }).children(messages.text("notFound")),
    Text(home, { size: "sm" }).children(messages.text("backToOverview")),
  );
};
