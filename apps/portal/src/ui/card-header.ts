import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const CardHeader = <Msg>({
  html,
  title,
  meta,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  meta?: LocalizedText | undefined;
}>): HtmlElement<Msg, "header"> =>
  html.header
    .class("flex flex-wrap items-center gap-x-4 gap-y-2")
    .children(
      html.h2.class("text-std-18B-160 me-auto").children(title),
      meta && html.p.class("text-muted-foreground text-xs break-all").children(meta),
    );
