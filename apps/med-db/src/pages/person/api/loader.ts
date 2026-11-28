import type { QueryClient } from "@tanstack/react-query";

import { publishedQueries } from "#/entities/catalog/index.ts";
import type { PersonDetail } from "#/entities/catalog/index.ts";

export const loadPersonPage = ({
  queryClient,
  id,
}: Readonly<{ queryClient: QueryClient; id: number }>): Promise<PersonDetail> =>
  queryClient.query(publishedQueries.person(id));
