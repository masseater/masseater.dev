import { shown } from "@masseater.dev/plover";
import { FailedState, Page } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { Note } from "#/ranking/index.ts";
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
  Page(html.main, { width: "lg", gap: "lg", padding: "lg" }).children(
    PageHeader(html),
    shown(queries.meta, {
      loading: (): View.Children<typeof RankingMessage.Type, never> => [
        Note({ html, text: messages.text("loading") }),
      ],
      failed: () => [FailedState(html, { title: messages.text("failed") })],
      ready: (meta) => RankingBody({ html, meta, queries, search, expanded }),
    }),
  );
