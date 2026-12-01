import type { Command, Component } from "@effect/ui";

import { REVEAL_STEP, revealMore } from "#/shared/lib/revealed.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

import { searchingFor } from "./keyword-update.ts";
import type { ListMessage, ListModel } from "./list-message.ts";

/** @stability experimental */
export type ListRoute = Extract<AppRouteType, Readonly<{ _tag: "Videos" | "Songs" | "People" }>>;

/** @stability experimental */
export type ListState = typeof ListModel.Type;

/** @stability experimental */
export type ListMsg = typeof ListMessage.Type;

/** @stability experimental */
export type ListStep<Queries> = Component.Update<
  ListState,
  ListMsg,
  never,
  Readonly<{ route: ListRoute }>,
  Queries
>;

/** @stability experimental */
export type Searching = Command.Requirements<ReturnType<typeof searchingFor>>;

/** @stability experimental */
export type ListNext<Queries> = Component.Step<ListState, ListMsg, never, Searching, Queries>;

/**
 * The first Model of a filtered list page: the first rows shown.
 *
 * @stability experimental
 */
export const listInit = (): ListState => ({ shown: REVEAL_STEP });

/**
 * The update of a filtered list page: show more rows near the end, and put a typed keyword in the URL.
 *
 * @stability experimental
 */
export const listUpdate = {
  ReachedEnd: <Queries>(step: ListStep<Queries>): ListNext<Queries> =>
    step.evolve({ shown: revealMore }),
  TypedKeyword: <Queries>(
    step: ListStep<Queries>,
    { keyword }: Readonly<{ keyword: string }>,
  ): ListNext<Queries> =>
    step.evolve({ shown: () => REVEAL_STEP }).run(searchingFor(step.props.route, keyword)),
  SubmittedKeyword: <Queries>(step: ListStep<Queries>): ListState => step.model,
};
