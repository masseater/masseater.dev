import { shown } from "@masseater.dev/plover";
import { Main } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { RankingSearch } from "#/ranking/index.ts";

import { PageHeader } from "./page-header.ts";
import { RankingBody } from "./ranking-body.ts";
import type { RankingQueries } from "./ranking-data.ts";
import type { RankingMessage } from "./ranking-message.ts";

/** @stability experimental */
export const RankingMain = ({
  html,
  queries,
  search,
  expanded,
}: Readonly<{
  html: Html.H<typeof RankingMessage.Type>;
  queries: RankingQueries;
  search: RankingSearch;
  expanded: readonly number[];
}>): HtmlElement<typeof RankingMessage.Type, "main"> =>
  Main(html, { width: "lg", gap: "lg", padding: "lg" }).children(
    PageHeader(html),
    shown(html, queries.meta, (meta) => RankingBody({ html, meta, queries, search, expanded })),
  );
