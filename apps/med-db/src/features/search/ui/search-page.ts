import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";
import { Html } from "effect/ui/html";

import type { SearchResults } from "#/shared/catalog-views/index.ts";
import { PersonLink } from "#/shared/person/index.ts";
import { SearchCatalog, withSearch } from "#/shared/read-catalog/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { SongLink } from "#/shared/song/index.ts";
import { KeywordForm, Loaded, PageSections, PillItem, Titled } from "#/shared/ui/index.ts";
import { VideoList } from "#/shared/video/index.ts";

/** @hime5 med-db.search-page.label */
const LABEL = "曲・メドレー・担当者";

const pills = <Msg>(
  html: Html.H<Msg>,
  items: readonly HtmlElement<Msg, "a">[],
): HtmlElement<Msg, "ul"> => {
  const listed = pipe(
    items,
    Arr.map((item, index) => PillItem(html).key(index.toString()).children(item)),
  );
  return html.ul.class("flex flex-wrap gap-2").attr("role", "list").children(listed);
};

const uploaderOf = ({ uploader }: Readonly<{ uploader: string | null }>): string => uploader ?? "";

const keywordArgs = (keyword: string | undefined): Readonly<{ keyword: string }> | undefined =>
  pipe(
    Option.fromUndefinedOr(keyword),
    Option.map(Str.trim),
    Option.filter(Str.isNonEmpty),
    Option.map((trimmed) => ({ keyword: trimmed })),
    Option.getOrUndefined,
  );

const results = <Msg>(
  html: Html.H<Msg>,
  { songs, videos, people }: SearchResults,
): HtmlElement<Msg, "div"> => {
  const songLinks = pipe(
    songs,
    Arr.map((song) => SongLink(html, { id: song.id, title: `♪ ${song.title}` })),
  );
  const personLinks = pipe(
    people,
    Arr.map((person) => PersonLink(html, person)),
  );
  return html.div
    .class("contents")
    .children(
      Titled(html, { title: "曲", count: songs.length }, pills(html, songLinks)),
      Titled(
        html,
        { title: "メドレー", count: videos.length },
        VideoList(html, { videos, describe: uploaderOf }),
      ),
      Titled(html, { title: "担当者", count: people.length }, pills(html, personLinks)),
    );
};

const searchBox = <Msg>(html: Html.H<Msg>, keyword: string): HtmlElement<Msg, "div"> => {
  const form = KeywordForm(html, {
    action: AppRoute.print(AppRoute.Search({ search: {} })),
    label: LABEL,
    keyword,
  });
  return html.div
    .class("flex flex-col gap-3")
    .children(
      html.h1.class("font-display text-3xl").children(`「${keyword}」の検索結果`),
      html.div.class("max-w-xl").children(form),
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
    const found = Loaded(html, {
      result: html.queries.results,
      shown: (searched) => results(html, searched),
    });
    return PageSections(html).children(searchBox(html, keyword), found);
  },
});

/** @stability experimental */
export const SearchPage = SearchPageNoDeps.pipe(withSearch);
