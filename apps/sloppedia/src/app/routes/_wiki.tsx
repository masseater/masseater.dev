import { createFileRoute } from "@tanstack/react-router";

import { WikiLayout } from "#/widgets/wiki-skin/index.ts";

export const Route = createFileRoute("/_wiki")({
  component: WikiLayout,
});
