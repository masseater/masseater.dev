import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** @hime5 portal.ui.stat.tone */
export type Tone = "income" | "expense" | "plain";

/** @stability experimental */
export const Stat = <Msg>({
  html,
  label,
  value,
  unit,
  tone = "plain",
  note = [],
}: Readonly<{
  html: Html.H<Msg>;
  label: LocalizedText;
  value: LocalizedText;
  unit?: LocalizedText;
  tone?: Tone;
  note?: View.Children<Msg, never>;
}>): HtmlElement<Msg, "section"> =>
  html.section
    .class(
      "bg-card text-card-foreground data-[tone=expense]:[&_h2]:text-expense-strong data-[tone=income]:[&_h2]:text-income-strong flex min-w-0 flex-col gap-2 rounded-xl border p-5",
    )
    .attr("data-tone", tone)
    .children(
      html.h2.class("text-std-16B-170 text-muted-foreground").children(label),
      html.p
        .class("flex items-baseline gap-1")
        .children(
          html.span.class("text-std-32B-150 tabular-nums").children(value),
          unit && html.span.class("text-muted-foreground text-sm").children(unit),
        ),
      html.div.class("text-muted-foreground min-h-5 text-sm").children(...note),
    );
