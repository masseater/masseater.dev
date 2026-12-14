import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { Search } from "lucide";

/** @hime5 portal.ui.search-field.kept */
type Kept = Readonly<Record<string, string | undefined>>;

type HiddenInput<Msg> = Html.VoidElement<
  Msg,
  never,
  Html.EventsOf<"input">,
  HTMLInputElement,
  "input"
>;

/** @hime5 portal.search-field.nothing-kept */
const NOTHING_KEPT: Kept = {};

const hiddenOf = <Msg>({
  html,
  kept,
}: Readonly<{ html: Html.H<Msg>; kept: Kept }>): readonly HiddenInput<Msg>[] =>
  pipe(
    kept,
    Rec.map(Option.fromUndefinedOr),
    Rec.getSomes,
    Rec.toEntries,
    Arr.map(([name, value]) => html.input.key(name).attrs({ name, type: "hidden", value })),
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
  html.search.class("w-full max-w-md min-w-0").children(
    html.form
      .class("relative")
      .attrs({ action, method: "get" })
      .children(
        ...hiddenOf({ html, kept }),
        Icon({ html, node: Search }).class(
          "text-muted-foreground pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2",
        ),
        html.input
          .class(
            "border-input focus-visible:ring-ring h-10 w-full rounded-md border bg-white pe-3 ps-9 text-base outline-hidden focus-visible:ring-2",
          )
          .attrs({
            "aria-label": label,
            enterkeyhint: "search",
            name: "keyword",
            placeholder: label,
            spellcheck: "false",
            type: "search",
            value: value ?? "",
          }),
      ),
  );
