import { defineMessages, pluralMessage } from "@r_masseater/plover";

/**
 * @hime5 sloppedia.messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja", "en"],
  defaultLocale: "ja",
  messages: {
    nav: { ja: "{$name} の案内", en: "{$name} navigation" },
    mainPage: { ja: "メインページ", en: "Main page" },
    categories: { ja: "カテゴリ一覧", en: "Categories" },
    toc: { ja: "目次", en: "Contents" },
    article: { ja: "記事", en: "Article" },
    source: { ja: "ソースを見る", en: "View source" },
    history: { ja: "履歴を見る", en: "View history" },
    category: { ja: "カテゴリ", en: "Category" },
    updated: { ja: "最終更新", en: "Last updated" },
    recent: { ja: "新着記事", en: "Recent articles" },
    random: { ja: "ランダムピックアップ", en: "Random picks" },
    welcome: { ja: "{$name}へようこそ", en: "Welcome to {$name}" },
    count: {
      ja: pluralMessage("count", { other: "{$count} 本" }),
      en: pluralMessage("count", { one: "{$count} article", other: "{$count} articles" }),
    },
  },
});

/** @stability experimental */
export const siteMessages = (): typeof messages => messages;
