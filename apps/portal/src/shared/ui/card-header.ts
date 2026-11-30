import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, pipe } from "effect";

/** @stability experimental */
export const CardHeader = <Msg>({
  html,
  title,
  meta,
}: Readonly<{ html: Html.H<Msg>; title: string; meta: Option.Option<string> }>): HtmlElement<
  Msg,
  "header"
> =>
  html.header.class("flex flex-wrap items-center gap-x-4 gap-y-2").children(
    html.h2.class("text-std-18B-160 mr-auto").children(title),
    pipe(
      meta,
      Option.map((text) => html.p.class("text-muted-foreground text-xs break-all").children(text)),
      Option.getOrNull,
    ),
  );
