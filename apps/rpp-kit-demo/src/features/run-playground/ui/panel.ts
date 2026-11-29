import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, pipe } from "effect";

/** @stability experimental */
export type Children<Msg> = View.Children<Msg, never>;

/** @stability experimental */
export const Panel = <Msg>({
  html,
  className,
  children,
}: Readonly<{ html: Html.H<Msg>; className: string; children: Children<Msg> }>): HtmlElement<
  Msg,
  "div"
> =>
  html.div
    .class(
      `border-border bg-card flex min-w-0 flex-col overflow-hidden rounded-lg border ${className}`,
    )
    .children(children);

/** @stability experimental */
export const PanelBody = <Msg>({
  html,
  children,
}: Readonly<{ html: Html.H<Msg>; children: Children<Msg> }>): HtmlElement<Msg, "div"> =>
  html.div.class("min-h-0 flex-1 overflow-auto").children(children);

/** @stability experimental */
export const PanelLabel = <Msg>({
  html,
  label,
  note,
}: Readonly<{ html: Html.H<Msg>; label: string; note: Option.Option<string> }>): HtmlElement<
  Msg,
  "div"
> =>
  html.div
    .class(
      "border-border text-muted-foreground flex items-baseline gap-2 border-b px-4 py-2 font-mono text-xs",
    )
    .children(
      label,
      ...pipe(
        note,
        Option.map((text) => html.span.class("font-sans").children(text)),
        Option.toArray,
      ),
    );
