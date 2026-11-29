import type { ScheduleDetail } from "@masseater.dev/portal-protocol";
import type { QueryClient } from "@tanstack/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { schedulesQueries } from "#/entities/schedule/index.ts";

const route = getRouteApi("/schedules/$id");

export const loadSchedulePage = ({
  queryClient,
  id,
}: Readonly<{ queryClient: QueryClient; id: string }>): Promise<unknown> =>
  queryClient.query(schedulesQueries({ id }).get.queryOptions());

export const useSchedule = (): ScheduleDetail | null => {
  const { id } = route.useParams();
  return useSuspenseQuery(schedulesQueries({ id }).get.queryOptions()).data;
};
