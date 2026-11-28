import { createRoute } from "@tanstack/react-router";

import { headOf, listMetas, personMeta } from "#/entities/catalog/index.ts";
import { PeoplePage, loadPeoplePage } from "#/pages/people/index.ts";
import { PersonPage, loadPersonPage } from "#/pages/person/index.ts";
import { idParams } from "#/shared/lib/id-params.ts";

import { headFrom, rootRoute, textSearch } from "./root.ts";

const peopleRoute = createRoute({ getParentRoute: () => rootRoute, path: "people" });

const peopleIndexRoute = createRoute({
  getParentRoute: () => peopleRoute,
  path: "/",
  validateSearch: textSearch,
  loader: ({ context }) => loadPeoplePage(context.queryClient),
  head: () => headOf(listMetas.people),
  component: PeoplePage,
});

const personRoute = createRoute({
  getParentRoute: () => peopleRoute,
  path: "$id",
  params: idParams,
  loader: ({ context, params }) =>
    loadPersonPage({ queryClient: context.queryClient, id: params.id }),
  head: headFrom(personMeta),
  component: PersonPage,
});

export const peopleTree = peopleRoute.addChildren([peopleIndexRoute, personRoute]);
