import { defineMessages } from "@r_masseater/plover";

/**
 * @hime5 sloppedia.app-messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja"],
  defaultLocale: "ja",
  messages: {
    mainPage: { ja: "メインページ" },
    categories: { ja: "カテゴリ一覧" },
    tagline: { ja: "趣味嗜好に偏った個人の百科事典もどき" },
    description: {
      ja: "masseater の個人の百科事典もどき。AI が調べたことを、あとの調べものの足場になるように書いてある。",
    },
    categoriesDescription: { ja: "Sloppedia の記事をカテゴリごとに並べた一覧" },
    notFound: { ja: "ページが見つからない" },
    notFoundMessage: { ja: "URL が間違っているか、記事が移動した可能性がある。" },
    back: { ja: "メインページへ戻る" },
    missing: { ja: "未作成の記事" },
  },
});
