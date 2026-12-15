import { defineMessages } from "@masseater.dev/plover";

/**
 * @hime5 mosaic.messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja"],
  defaultLocale: "ja",
  messages: {
    galleryTitle: { ja: "サムネイルのモザイクアート" },
    galleryDescription: {
      ja: "キャラクターの公式イラストを、そのキャラクターを使った動画のサムネイルだけで組んだモザイクアート",
    },
    mosaicDescription: { ja: "動画のサムネイルを一枚ずつ並べて描いた{$character}" },
    creditsTitle: { ja: "{$mosaic} のクレジット" },
    creditsDescription: { ja: "{$mosaic} に使用したサムネイルの動画と作者の一覧" },
    thumbnailRights: { ja: "使用したサムネイルの権利は各動画に帰属します" },
    notFound: { ja: "ページが見つかりません" },
    backToList: { ja: "一覧に戻る" },
    stage: {
      ja: "モザイクアート。ドラッグで移動、ホイールかピンチで拡大、サムネイルを押すと動画の情報が出ます",
    },
    noCredits: { ja: "クレジットはまだありません" },
    loading: { ja: "読み込み中" },
    credits: { ja: "クレジット" },
    source: { ja: "ソースコード" },
    close: { ja: "閉じる" },
    watchOn: { ja: "{$service}で見る" },
    searchPlaceholder: { ja: "曲名やボカロPで探す" },
    nothing: { ja: "見つかりませんでした" },
    backToMosaic: { ja: "モザイクに戻る" },
    regenerate: { ja: "再構成" },
    shareOn: { ja: "{$service}で共有" },
  },
});
