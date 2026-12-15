import type { LocalizedText } from "@masseater.dev/plover";
import { Button, Form, Input, SearchForm } from "@masseater.dev/plover/ui";
import type { HtmlElement, VoidHtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";

/** @hime5 med-db.keyword-form.name */
const NAME = "keyword";

/**
 * @hime5 med-db.keyword-form.field
 * @stability experimental
 */
export type Field = Readonly<{ label: LocalizedText; keyword: string | undefined }>;

const input = <Msg>(
  html: Html.H<Msg>,
  { label, keyword, typed }: Field & Readonly<{ typed?: ((keyword: string) => Msg) | undefined }>,
): VoidHtmlElement<Msg, "input"> =>
  Input(html, {
    label,
    kind: "search",
    autocomplete: "off",
    name: NAME,
    value: keyword ?? "",
    placeholder: label,
    onUpdate: typed,
  }).attrs({
    enterkeyhint: "search",
    autocorrect: "off",
    autocapitalize: "none",
    spellcheck: "false",
  });

const submit = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "button"> =>
  Button(html, { props: { type: "submit" } }).children(messages.text("search"));

/** @stability experimental */
export const KeywordForm = <Msg>(
  html: Html.H<Msg>,
  { action, ...field }: Field & Readonly<{ action: string }>,
): HtmlElement<Msg, "search"> =>
  html.search.children(SearchForm(html, { action }).children(input(html, field), submit(html)));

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
    Form(html, {
      onEmit: () => submitted,
      view: (form) => form.root(html.form).children(input(html, { ...field, typed }), submit(html)),
    }),
  );

/** @stability experimental */
export const SiteSearch = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "search"> =>
  KeywordForm(html, {
    action: AppRoute.print(AppRoute.Search({ search: {} })),
    label: messages.text("searchLabel"),
    keyword: "",
  });
