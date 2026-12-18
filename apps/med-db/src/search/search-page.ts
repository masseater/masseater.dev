import { shown } from "@masseater.dev/plover";
import { Heading, Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option, Schema, String as Str, pipe } from "effect";
import { Html } from "effect/ui/html";

import { SearchCatalog, withSearch } from "#/read-catalog/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { messages, KeywordForm, PageSections } from "#/ui/index.ts";

import { SearchResultList } from "./search-results.ts";

const keywordArgs = (keyword: string | undefined): Readonly<{ keyword: string }> | undefined =>
  pipe(
    Option.fromUndefinedOr(keyword),
    Option.map(Str.trim),
    Option.filter(Str.isNonEmpty),
    Option.map((trimmed) => ({ keyword: trimmed })),
    Option.getOrUndefined,
  );

const searchBox = <Msg>(html: Html.H<Msg>, keyword: string): HtmlElement<Msg, "div"> => {
  const form = KeywordForm(html, {
    action: AppRoute.print(AppRoute.Search({ search: {} })),
    label: messages.text("searchLabel"),
    keyword,
  });
  return Stack(html.div, { gap: "md" }).children(
    Heading(html, { level: 1 }).children(messages.text("searchResults", { keyword })),
    form,
  );
};

const SearchPageNoDeps = Html.component({
  name: "SearchPage",
  props: Schema.Struct({ route: AppRoute.subset(["Search"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    results: {
      query: SearchCatalog,
      args: ({ props }) => keywordArgs(props.route.search.keyword),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const keyword = html.props.route.search.keyword ?? "";
    const box = searchBox(html, keyword);
    if (!Str.isNonEmpty(Str.trim(keyword))) {
      return PageSections(html).children(box);
    }
    const found = shown(html, html.queries.results, (searched) => SearchResultList(html, searched));
    return PageSections(html).children(box, found);
  },
});

/** @stability experimental */
export const SearchPage = SearchPageNoDeps.pipe(withSearch);
