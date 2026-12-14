import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { BASE_PATH } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const NotFoundView = <Msg>({
  html,
}: Readonly<{ html: Html.H<Msg> }>): HtmlElement<Msg, "main"> =>
  html.main.class("mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6").children(
    html.h1.class("font-serif text-2xl").children(messages.text("notFound")),
    html.p.children(messages.text("notFoundMessage")),
    html.a
      .class("text-wiki-link hover:underline")
      .attrs({ href: `${BASE_PATH}/` })
      .children(messages.text("back")),
  );
