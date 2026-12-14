import type { HtmlElement, VoidHtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";

/** @hime5 med-db.keyword-form.name */
const NAME = "keyword";

/** @hime5 med-db.keyword-form.input */
const INPUT =
  "border-input bg-muted selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full min-w-0 rounded-full border px-4 py-1 text-base shadow-xs outline-hidden transition-colors focus-visible:ring-3 md:text-sm";

/**
 * @hime5 med-db.keyword-form.field
 * @stability experimental
 */
export type Field = Readonly<{ label: string; keyword: string | undefined }>;

const input = <Msg>(html: Html.H<Msg>, { label, keyword }: Field): VoidHtmlElement<Msg, "input"> =>
  html.input.class(INPUT).attrs({
    type: "search",
    name: NAME,
    value: keyword ?? "",
    placeholder: label,
    "aria-label": label,
    enterkeyhint: "search",
    autocorrect: "off",
    autocapitalize: "none",
    spellcheck: "false",
  });

const submit = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "button"> =>
  html.button
    .class(buttonVariants({ size: "lg" }), "rounded-full font-bold")
    .attr("type", "submit")
    .children(messages.text("search"));

/** @stability experimental */
export const KeywordForm = <Msg>(
  html: Html.H<Msg>,
  { action, ...field }: Field & Readonly<{ action: string }>,
): HtmlElement<Msg, "search"> =>
  html.search.children(
    html.form
      .class("flex gap-2")
      .attrs({ action, method: "get" })
      .children(input(html, field), submit(html)),
  );

/** @stability experimental */
export const KeywordFilter = <Msg>(
  html: Html.H<Msg>,
  {
    typed,
    submitted,
    ...field
  }: Field & Readonly<{ typed: (keyword: string) => Msg; submitted: Msg }>,
): HtmlElement<Msg, "search"> =>
  html.search.children(
    html.form
      .class("flex gap-2")
      .on("submit", submitted)
      .children(
        input(html, field).on("input", ({ value }) => typed(value)),
        submit(html),
      ),
  );

/** @stability experimental */
export const SiteSearch = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "search"> =>
  KeywordForm(html, {
    action: AppRoute.print(AppRoute.Search({ search: {} })),
    label: messages.text("searchLabel"),
    keyword: "",
  });
