import { defineMessages, msg } from "@masseater.dev/plover";

/**
 * @hime5 rpp-kit-demo.messages.messages
 * @stability experimental
 */
export const messages = defineMessages({
  locales: ["ja"],
  defaultLocale: "ja",
  messages: {
    notFound: { ja: "ページが見つかりません" },
    back: { ja: "デモに戻る" },
    heroTitle: { ja: "REAPER のプロジェクトを、そのまま import する" },
    source: { ja: "GitHub で見る" },
    play: { ja: "再生" },
    stop: { ja: "停止" },
    bpm: { ja: "{$bpm} BPM" },
    meter: { ja: "{$numerator}/{$denominator}" },
    clock: { ja: "{$position} / {$length}" },
    notes: { ja: msg.plural("count", { other: "{$count} ノート" }) },
    console: { ja: "コンソール" },
    generatedNote: { ja: "自動生成" },
    pending: { ja: "実行中" },
    timeout: { ja: "3 秒で打ち切りました" },
    broken: { ja: "実行結果を読めませんでした" },
  },
});
