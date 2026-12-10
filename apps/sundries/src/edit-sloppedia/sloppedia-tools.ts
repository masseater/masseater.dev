import { toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { Effect } from "effect";

import { registerPublishTool } from "#/api/index.ts";
import type { ContentBroker } from "#/api/index.ts";

import { ArticleInput } from "./sloppedia-input.ts";
import { articleContent } from "./sloppedia-markdown.ts";

/** @hime5 sundries.edit-sloppedia.sloppedia-tools.sloppedia-bindings */
export type SloppediaBindings = Readonly<{ SLOPPEDIA_GITHUB: ContentBroker }>;

/** @hime5 sundries.sloppedia-tools.site */
const SITE = "https://masseater.dev/sloppedia";

export const registerSloppediaTools = ({
  SLOPPEDIA_GITHUB,
}: SloppediaBindings): ((server: McpServer) => McpServer) =>
  registerPublishTool({
    broker: SLOPPEDIA_GITHUB,
    name: "write_sloppedia_article",
    description: `Add or rewrite an article in Sloppedia (${SITE}/), the owner's opinionated Wikipedia-like encyclopedia.`,
    schema: toolSchemaOf(ArticleInput),
    publication: (article) =>
      Effect.succeed({
        path: `apps/sloppedia/content/${article.slug}.md`,
        branch: `sloppedia/${article.slug}`,
        title: (verb) => `docs(sloppedia): ${verb} ${article.slug}`,
        content: articleContent(article),
      }),
    url: (article) => `${SITE}/${article.slug}`,
  });
