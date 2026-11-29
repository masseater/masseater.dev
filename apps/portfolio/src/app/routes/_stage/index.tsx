import { createFileRoute } from "@tanstack/react-router";

import { homeHead, HomePage } from "#/pages/home/index.ts";

import baseCss from "@masseater.dev/tactics-base/styles.css?url";

export const Route = createFileRoute("/_stage/")({
  head: () => ({ ...homeHead, links: [...homeHead.links, { rel: "stylesheet", href: baseCss }] }),
  component: HomePage,
});
