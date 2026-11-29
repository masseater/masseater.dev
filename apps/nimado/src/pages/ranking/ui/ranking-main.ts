import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { AsyncResult } from "effect/reactivity";

import { Note, TEXT } from "#/entities/ranking/index.ts";
import type { RankingSearch } from "#/entities/ranking/index.ts";

import { PageHeader } from "./page-header.ts";
import { RankingBody } from "./ranking-body.ts";
import type { RankingQueries } from "./ranking-data.ts";
import type { RankingMessage } from "./ranking-message.ts";

type Msg = typeof RankingMessage.Type;

/** @stability experimental */
export const RankingMain = ({
  html,
  queries,
  search,
  expanded,
}: Readonly<{
  html: Html.H<Msg>;
  queries: RankingQueries;
  search: RankingSearch;
  expanded: readonly number[];
}>): HtmlElement<Msg, "main"> =>
  html.main.class("mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8").children(
    PageHeader(html),
    AsyncResult.match(queries.meta, {
      onInitial: () => [Note({ html, text: TEXT.loading })],
      onFailure: () => [Note({ html, text: TEXT.failed })],
      onSuccess: ({ value }) => RankingBody({ html, meta: value, queries, search, expanded }),
    }),
  );
