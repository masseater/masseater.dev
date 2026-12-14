import { defineMessages } from "@masseater.dev/plover";

/**
 * @hime5 watashi-mcp.messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja"],
  defaultLocale: "ja",
  messages: {
    owner: { ja: "watashi-mcp の持ち主だけが使う画面です。" },
    notFound: { ja: "ページが見つかりません" },
    server: { ja: "MCP サーバーは {$url} にあります。" },
  },
});
