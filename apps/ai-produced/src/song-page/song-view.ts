import { verbatim } from "@masseater.dev/plover";
import { Heading, Page } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { DawStage } from "#/song-page/daw-stage.ts";

/** @stability experimental */
export const SongView = <Msg>({
  html,
  slug,
  title,
}: Readonly<{ html: Html.H<Msg>; slug: string; title: string }>): HtmlElement<Msg, "main"> =>
  Page(html.main, { width: "xl", gap: "none" }).children(
    Heading(html, { level: 1, hidden: true }).children(verbatim(title)),
    html.div.onMount(DawStage({ slug })),
  );
