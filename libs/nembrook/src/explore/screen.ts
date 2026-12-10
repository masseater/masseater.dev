import type { HtmlElement } from "@masseater.dev/effect-ui";

import type { Songbook } from "#/explore-songs/index.ts";
import { ExplorePageMessage, PAGE } from "#/explore/messages.ts";
import type { ExploreMessage, ExploreModel } from "#/explore/messages.ts";
import { joinRows, matchingJoins, matchingStacks, stackRows } from "#/explore/rows.ts";
import type { Work } from "#/project/index.ts";
import type { Song } from "#/song/index.ts";

import type { Listing } from "./cells.ts";
import { Filters } from "./filters.ts";
import { IdeaForm, IdeaNotes } from "./ideas.ts";
import { JoinTable, StackTable } from "./tables.ts";

/** @hime5 nembrook.screen.more */
const MORE = `次の ${PAGE} 件を表示`;

/**
 * @stability experimental
 * @hime5 nembrook.explore.screen
 */
export interface Screen {
  readonly listing: Listing;
  readonly model: ExploreModel;
  readonly songbook: Songbook;
  readonly work: Work;
  readonly songs: readonly Song[];
}

/** @hime5 nembrook.explore.screen.found */
interface Found {
  readonly table: HtmlElement<ExploreMessage, "div">;
  readonly more: boolean;
}

const stacksOf = ({ listing, model, songbook, work }: Screen): Found => {
  const found = matchingStacks({ songbook, filter: model });
  const rows = stackRows({ found, ideas: work.ideas, limit: model.limit });
  return { table: StackTable({ listing, rows }), more: found.length > model.limit };
};

const joinsOf = ({ listing, model, songbook, work }: Screen): Found => {
  const found = matchingJoins({ songbook, filter: model });
  const rows = joinRows({ found, ideas: work.ideas, limit: model.limit });
  return { table: JoinTable({ listing, rows }), more: found.length > model.limit };
};

/** @stability experimental */
export const ExploreScreen = (screen: Screen): HtmlElement<ExploreMessage, "main"> => {
  const { listing, model, work, songs } = screen;
  const { html } = listing;
  const found = { stack: stacksOf, join: joinsOf }[model.kind](screen);
  const more = html.button
    .class("btn")
    .attr("type", "button")
    .on("click", ExplorePageMessage.ClickedMore())
    .children(MORE);
  return html.main(
    html.h1.class("sr").children("探索"),
    Filters({ html, model, songs }),
    IdeaForm({ html, model }),
    IdeaNotes({ html, ideas: work.ideas, requests: work.requests }),
    found.table,
    found.more && html.div.class("row").children(more),
  );
};
