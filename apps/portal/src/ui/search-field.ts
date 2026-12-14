import type { LocalizedText } from "@masseater.dev/plover";
import { Input, SearchForm } from "@masseater.dev/plover/ui";
import type { HtmlElement, VoidHtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @hime5 portal.ui.search-field.kept */
type Kept = Readonly<Record<string, string | undefined>>;

/** @hime5 portal.search-field.nothing-kept */
const NOTHING_KEPT: Kept = {};

const hiddenOf = <Msg>({
  html,
  kept,
}: Readonly<{ html: Html.H<Msg>; kept: Kept }>): readonly VoidHtmlElement<Msg, "input">[] =>
  pipe(
    kept,
    Rec.map(Option.fromUndefinedOr),
    Rec.getSomes,
    Rec.toEntries,
    Arr.map(([name, value]) =>
      Input(html, { props: { value } }).key(name).attrs({ name, type: "hidden" }),
    ),
  );

/** @stability experimental */
export const SearchField = <Msg>({
  html,
  action,
  label,
  value,
  kept = NOTHING_KEPT,
}: Readonly<{
  html: Html.H<Msg>;
  action: string;
  label: LocalizedText;
  value: string | undefined;
  kept?: Readonly<Record<string, string | undefined>>;
}>): HtmlElement<Msg, "search"> =>
  html.search.children(
    SearchForm(html, { action }).children(
      ...hiddenOf({ html, kept }),
      Input(html, { props: { value: value ?? "" } }).attrs({
        "aria-label": label,
        enterkeyhint: "search",
        name: "keyword",
        placeholder: label,
        spellcheck: "false",
        type: "search",
      }),
    ),
  );
