import { Option, Record, Struct, pipe } from "effect";
import type { Router, View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type {
  AppServices,
  Failing,
  NotFound,
  Page,
  PageHead,
  Shell,
} from "#/shared/model/index.ts";

type Shown = Readonly<{ _tag: string }>;

type Pages = Readonly<Record<string, Page<never>>>;

/** @internal */
export interface RootParts<Route extends Shown> {
  readonly shell: Option.Option<Shell<Route>>;
  readonly pages: Pages;
  readonly notFound: NotFound;
}

/** @internal */
export type Content<Route> = <Msg>(
  html: Html.H<Msg>,
  route: Route,
  failing: Failing<Msg>,
) => View.Content<Msg, AppServices>;

const NOTHING: readonly Router.Page<AppServices>[] = [];

const pageOf = (pages: Pages, route: Shown): Option.Option<Page<never>> =>
  Record.get(pages, Struct.get(route, "_tag"));

/** @internal */
export const headOf =
  <Route extends Shown>({ pages, notFound }: Pick<RootParts<Route>, "pages" | "notFound">) =>
  (route: Route): PageHead =>
    Option.match(pageOf(pages, route), {
      onNone: () => notFound.head,
      onSome: (found) => found.head(route),
    });

/** @internal */
export const prefetchOf = (
  routes: Readonly<{ routes: Readonly<Record<string, unknown>> }>,
  pages: Pages,
): Router.PrefetchMap<Router.Routes> =>
  pipe(
    routes.routes,
    Record.map(
      (_route, tag) =>
        (route: Shown): readonly Router.Page<AppServices>[] =>
          Option.match(Record.get(pages, tag), {
            onNone: () => NOTHING,
            onSome: (found) => found.prefetched(route),
          }),
    ),
  );

/** @internal */
export const contentOf =
  <Route extends Shown>({ shell, pages, notFound }: RootParts<Route>): Content<Route> =>
  (html, route, failing) => {
    const page = Option.match(pageOf(pages, route), {
      onNone: () => notFound.view(html),
      onSome: (found) => found.mount(html, route, failing),
    });
    return Option.match(shell, {
      onNone: () => page,
      onSome: (around) =>
        around(html, { key: "shell", props: { route }, slots: { page }, ...failing }),
    });
  };
