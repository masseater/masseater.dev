import { plain, verbatim } from "@masseater.dev/plover";
import { Heading, Page, Text } from "@masseater.dev/plover/ui";
import { Schema } from "effect";

import { MCP_URL, SITE_NAME } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const HomePage = plain("HomePage", Schema.Struct({}), (html) =>
  Page(html.main, { width: "sm", gap: "md" }).children(
    Heading(html, { level: 1, size: "lg" }).children(verbatim(SITE_NAME)),
    Text(html.p).children(messages.text("server", { url: MCP_URL })),
  ),
);
