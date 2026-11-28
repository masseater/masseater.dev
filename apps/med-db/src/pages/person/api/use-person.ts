import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { publishedQueries } from "#/entities/catalog/index.ts";
import type { PersonDetail } from "#/entities/catalog/index.ts";

const route = getRouteApi("/people/$id");

export const usePerson = (): PersonDetail => {
  const { id } = route.useParams();
  return useSuspenseQuery(publishedQueries.person(id)).data;
};
