import { COLLECTOR_SCHEDULES } from "./collector-schedules.ts";
import type { ScheduleDefinition } from "./schedule-definition.ts";
import { JST } from "./schedule-definition.ts";
import { promptOf } from "./schedule-prompt.ts";

/** @hime5 holon-mcp.schedules.opus */
const OPUS = "claude-opus-5-6";

/** @hime5 holon-mcp.schedules.schedules */
export const SCHEDULES: readonly ScheduleDefinition[] = [
  ...COLLECTOR_SCHEDULES,
  {
    id: "daily-check",
    name: "日次監査",
    description: "全リポジトリの日次監査",
    cron: "10 14 * * *",
    timezone: JST,
    model: OPUS,
    prompt: promptOf({
      purpose:
        "持ち主の全リポジトリで、各リポジトリの検査では見つからない問題を毎日見つけ、直せるスレッドに届ける。",
      sources: "mstyle スキルの usecases/daily-check.md と、それぞれが指す情報源。",
      work: "mstyle スキルの usecases/audit.md に従い、usecases/daily-check.md を実行する。daily-check の表の検査は上から順にすべて実行する。",
      report:
        "日本語の報告を、このスレッドとコーディネーターに同じ文面で送る。見つかった検査だけを載せ、1 件を 2 文以内で書く。何も見つからなければ 1 行にする。",
      done: "報告を送り、この実行で開いた PR がすべてマージかクローズされ、このスレッドが resolve されている。",
    }),
  },
  {
    id: "med-db-daily-import",
    name: "メドレー新着の取り込み",
    description: "ニコニコ動画に新しく投稿されたメドレーをメドDBに追加する",
    cron: "23 13 * * *",
    timezone: JST,
    project: "med-db",
    prompt: promptOf({
      purpose:
        "直近 7 日にニコニコ動画へ投稿されたメドレーを、メドDB のデータにちょうど 1 ファイルずつ載せる。",
      sources:
        "ニコニコ動画のスナップショット検索 API が返す、メドレーの 4 つのタグに完全一致する直近 7 日の動画と、masseater/med-db の apps/med-db/data/videos にある登録済みの動画。",
      work: "masseater/med-db の apps/med-db/docs/import-new-medleys.md の手順で取り込む。登録済みの動画には何も書き込まない。",
      report:
        "足した件数と、足すか結び付けた動画の contentId とタイトルを、このスレッドに書く。何も無ければ「新着なし」の 1 行にする。",
      done: "期間中の動画がすべて masseater/med-db の main の apps/med-db/data/videos にちょうど 1 ファイルずつあり、このスレッドが resolve されている。",
    }),
  },
  {
    id: "weekly-review",
    name: "週次振り返り",
    description: "1 週間の作業を振り返る",
    cron: "54 9 * * 6",
    timezone: JST,
    model: OPUS,
    prompt: promptOf({
      purpose:
        "直前の週（月曜から日曜、JST）にこのプロジェクトで何をしたかを、週の記録として残す。",
      sources:
        "その週に動いたこのプロジェクトのスレッド、持ち主の全リポジトリでその週にマージされた PR、その週に公開した記事とページ。",
      work: "project-records スキルの weekly-review ユースケースを実行する。",
      report:
        "記録を書いたら、https://portal.masseater.dev/weeks へのリンクをこのスレッドに 1 行で書く。",
      done: "その週の記録が watashi に書かれ、このスレッドが resolve されている。",
    }),
  },
];
