import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { DawStage } from "#/song-page/daw-stage.ts";

/** @stability experimental */
export const SongView = <Msg>({
  html,
  slug,
  title,
}: Readonly<{ html: Html.H<Msg>; slug: string; title: string }>): HtmlElement<Msg, "main"> =>
  html.main
    .class("min-h-dvh")
    .children(
      html.h1.class("sr-only").children(verbatim(title)),
      html.div.class("min-h-dvh").onMount(DawStage({ slug })),
    );
