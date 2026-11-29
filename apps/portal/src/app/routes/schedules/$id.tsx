import { createFileRoute } from "@tanstack/react-router";

import { SchedulePage, loadSchedulePage } from "#/pages/schedule/index.ts";

export const Route = createFileRoute("/schedules/$id")({
  loader: ({ context, params }) =>
    loadSchedulePage({ queryClient: context.queryClient, id: params.id }),
  component: SchedulePage,
});
