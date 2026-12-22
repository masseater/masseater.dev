import { Heading, Link, Text, tones, Main } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

import { BASE_PATH } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const NotFoundView = <Msg>({
  html,
}: Readonly<{ html: Html.H<Msg> }>): ReturnType<Html.H<Msg>["main"]["attr"]> =>
  Main(html, { width: "xl", gap: "md", padding: "md" }).children(
    Heading(html, { level: 1, size: "lg" }).children(messages.text("notFound")),
    Text(html.p).children(messages.text("notFoundMessage")),
    Link(html, { href: `${BASE_PATH}/`, tone: tones().primary }).children(messages.text("back")),
  );
