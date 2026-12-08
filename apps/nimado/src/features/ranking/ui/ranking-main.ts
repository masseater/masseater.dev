import type { HtmlElement } from "@masseater.dev/effect-ui";
import { shown } from "@masseater.dev/plover";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { Note, TEXT } from "#/shared/ranking/index.ts";
import type { RankingSearch } from "#/shared/ranking/index.ts";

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
  html.main.class("mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8").children(
    PageHeader(html),
    shown(queries.meta, {
      loading: (): View.Children<typeof RankingMessage.Type, never> => [
        Note({ html, text: TEXT.loading }),
      ],
      failed: () => [Note({ html, text: TEXT.failed })],
      ready: (meta) => RankingBody({ html, meta, queries, search, expanded }),
    }),
  );
