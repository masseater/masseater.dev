import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

/** @stability experimental */
export const Card = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "section"> =>
  html.section.class(
    "bg-card text-card-foreground flex min-w-0 flex-col gap-4 rounded-xl border p-5 sm:p-6",
  );
