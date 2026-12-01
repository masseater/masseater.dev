import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

/** @stability experimental */
export const PageTitle = <Msg>(
  html: Html.H<Msg>,
  { title, description }: Readonly<{ title: string; description: string }>,
): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-col gap-2")
    .children(
      html.h1.class("font-display text-3xl").children(title),
      html.p.class("text-muted-foreground").children(description),
    );

/** @stability experimental */
export const PageSections = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  html.div.class("flex flex-col gap-10");

/** @stability experimental */
export const PillItem = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "li"> =>
  html.li.class(
    "bg-card hover:border-primary rounded-full border px-4 py-2 font-bold transition-colors",
  );
