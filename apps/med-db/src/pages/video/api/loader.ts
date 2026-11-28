import type { QueryClient } from "@tanstack/react-query";

import { publishedQueries } from "#/entities/catalog/index.ts";
import type { VideoDetail } from "#/entities/catalog/index.ts";

export const loadVideoPage = ({
  queryClient,
  id,
}: Readonly<{ queryClient: QueryClient; id: number }>): Promise<VideoDetail> =>
  queryClient.query(publishedQueries.video(id));
