import { defineMessages } from "@masseater.dev/plover";

/**
 * @hime5 effect-ui.messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja", "en"],
  defaultLocale: "ja",
  messages: {
    failed: { ja: "ページを表示できませんでした", en: "This page could not be shown" },
    retry: { ja: "時間をおいて開き直してください。", en: "Open it again in a little while." },
    notFound: { ja: "ページが見つかりません", en: "Page not found" },
  },
});
