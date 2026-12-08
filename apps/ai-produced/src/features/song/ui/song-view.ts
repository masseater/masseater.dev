import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { DawStage } from "#/features/song/model/daw-stage.ts";

/** @stability experimental */
export const SongView = <Msg>({
  html,
  slug,
  title,
}: Readonly<{ html: Html.H<Msg>; slug: string; title: string }>): HtmlElement<Msg, "main"> =>
  html.main
    .class("min-h-dvh")
    .children(
      html.h1.class("sr-only").children(title),
      html.div.class("min-h-dvh").onMount(DawStage({ slug })),
    );
