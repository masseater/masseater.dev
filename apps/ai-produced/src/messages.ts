import { defineMessages } from "@masseater.dev/plover";

/**
 * @hime5 ai-produced.messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja"],
  defaultLocale: "ja",
  messages: {
    description: { ja: "AI がコードだけで作った曲" },
    notFound: { ja: "ページが見つからない" },
    back: { ja: "曲の一覧へ戻る" },
    summary: { ja: "{$style} · {$tempo} BPM · {$length}" },
  },
});
