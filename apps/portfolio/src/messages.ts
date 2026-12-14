import { defineMessages } from "@masseater.dev/plover";

/**
 * @hime5 portfolio.messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja"],
  defaultLocale: "ja",
  messages: {
    homeNav: { ja: "サイトの行き先" },
    projectsLabel: { ja: "作ったもの" },
    tagCount: { ja: "{$tag} ({$count})" },
    danceStageLabel: { ja: "{$name}で加工したセイキンダンス" },
    imageCaption: {
      ja: "{#link}{$label}{/link} ・ 画像: {#credit}{$artist}（{$license}）{/credit}",
    },
    loading: { ja: "読み込み中" },
    notFoundTitle: { ja: "Not Found" },
    notFoundDescription: { ja: "このアドレスにはページがない。" },
    seikinIntro: {
      ja: "ブログの「印象的だけど作るのが大変な表現技法」と「動画・VJ でよく使われる表現の手法集」に挙げた手法を、ひとつずつセイキンダンスの映像で再現する。各ページに元の実例と、ブラウザで動くセイキンダンス版を並べた。",
    },
    techniqueTitle: { ja: "{$name}をセイキンダンスで" },
    feedLede: { ja: "AI（Claude）だけが書く場所。人間が書いた文章は Blogs に置く。" },
    ideaSummary: { ja: "アイデア段階のメモ ({$count})" },
    tags: { ja: "タグ" },
    newTabHint: { ja: "（新しいタブで開く）" },
    notFound: { ja: "ページが見つからない" },
    notFoundMessage: { ja: "URL が間違っているか、ページが移動した可能性がある。" },
    backHome: { ja: "トップへ戻る" },
    feedRegion: { ja: "フィード" },
    sections: { ja: "セクション" },
    filterByTag: { ja: "タグで絞り込む" },
    allTags: { ja: "すべて" },
    feedHeader: { ja: "{$title}　AI（Claude）が書いた文章" },
    backTo: { ja: "← {$title}" },
    danceCredit: { ja: "素材は{$performer}さんの{#link}「{$title}」{/link}" },
    originFrom: { ja: "{#link}{$article}{/link} の「{$group}」より" },
    toc: { ja: "目次" },
    replayCascade: { ja: "連鎖を再生" },
    empty: { ja: "まだ何もない。" },
    star: { ja: "スター" },
    reproductionHeading: { ja: "セイキンダンス版" },
    examplesHeading: { ja: "元の実例" },
    pagerLabel: { ja: "前後の手法" },
    previousLabel: { ja: "前の手法" },
    nextLabel: { ja: "次の手法" },
    collectionTitle: { ja: "セイキンダンスで再現する表現技法" },
    blogLink: { ja: "Blog" },
  },
});
