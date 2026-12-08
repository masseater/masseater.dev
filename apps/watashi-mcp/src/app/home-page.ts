import { plain } from "@masseater.dev/plover";
import { Schema } from "effect";

import { MCP_URL, SITE_NAME } from "#/shared/config/index.ts";

/** @stability experimental */
export const HomePage = plain("HomePage", Schema.Struct({}), (html) =>
  html.main
    .class("mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-4 p-6")
    .children(
      html.h1.class("text-2xl font-semibold").children(SITE_NAME),
      html.p.children(`MCP サーバーは ${MCP_URL} にあります。`),
    ),
);
