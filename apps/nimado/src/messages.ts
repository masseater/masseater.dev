import { defineMessages } from "@masseater.dev/plover";

/**
 * @hime5 nimado.messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja"],
  defaultLocale: "ja",
  messages: {
    pageOf: { ja: "{$page} / {$pages}" },
    videoLink: { ja: "{$site} {$id}" },
    sortNico: { ja: "ニコニコ" },
    sortYoutubeLead: { ja: "YouTube が多い" },
    sortNicoLead: { ja: "ニコニコが多い" },
    periodAll: { ja: "累計" },
    periodDays: { ja: "{$days} 日" },
    periodCustom: { ja: "期間指定" },
    kindOriginal: { ja: "オリジナル" },
    kindAll: { ja: "カバーも含む" },
    description: { ja: "ボカロ曲のニコニコ動画と YouTube の再生数を並べて比べる" },
    about: { ja: "このサイトについて" },
    sort: { ja: "並び順" },
    period: { ja: "期間" },
    kind: { ja: "種類" },
    search: { ja: "曲名・作者" },
    from: { ja: "から" },
    to: { ja: "まで" },
    song: { ja: "曲" },
    ranking: { ja: "再生数ランキング" },
    nico: { ja: "ニコニコ" },
    gap: { ja: "差" },
    previous: { ja: "前へ" },
    next: { ja: "次へ" },
    loading: { ja: "読み込み中" },
    failed: { ja: "データを読み込めませんでした" },
    short: { ja: "この期間のデータはまだない" },
    empty: { ja: "該当なし" },
    asOf: { ja: "{$time} 時点" },
    notFound: { ja: "ページが見つからない" },
    backToRanking: { ja: "ランキングに戻る" },
    aboutTitle: { ja: "nimado について" },
    aboutBack: { ja: "ランキング" },
    aboutDataTitle: { ja: "データ" },
    aboutData: {
      ja: "曲と動画の対応は {#vocadb}VocaDB{/vocadb} のデータ（{#ccBy}CC BY 4.0{/ccBy}）を使っている。",
    },
    aboutCounts: {
      ja: "ニコニコ動画の再生数は {#nicoApi}ニコニコ動画 スナップショット検索 API{/nicoApi} から、YouTube の再生数は YouTube API Services（YouTube Data API）から毎朝取得している。ニコニコ動画の再生数は YouTube から得た値ではない。",
    },
    aboutBest: {
      ja: "曲ごとの値は、その曲の動画のうち再生数がいちばん多いものである。YouTube の値は 30 日を超えて保存しない。",
    },
    aboutYoutubeTitle: { ja: "YouTube API Services" },
    aboutYoutube: {
      ja: "このサイトは YouTube API Services を使っている。YouTube のデータを含むページを見ることで、{#youtubeTerms}YouTube 利用規約{/youtubeTerms}に同意したものとみなされる。",
    },
    aboutPrivacyTitle: { ja: "プライバシー" },
    aboutPrivacy: {
      ja: "このサイトは Cookie を使わず、見た人の情報を YouTube にも Google にも送らない。アクセス数は Cookie を使わない Cloudflare Web Analytics で数えている。YouTube API Services が扱うデータについては {#googlePrivacy}Google プライバシー ポリシー{/googlePrivacy} を参照のこと。",
    },
    aboutSourceTitle: { ja: "ソースコード" },
    aboutSource: { ja: "{#github}GitHub{/github}" },
  },
});
