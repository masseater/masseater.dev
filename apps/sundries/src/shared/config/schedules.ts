import type { ScheduleDefinition } from "./schedule-definition.ts";

const JST = "Asia/Tokyo";
const OPUS = "claude-opus-5-5";

export const SCHEDULES: readonly ScheduleDefinition[] = [
  {
    id: "daily-check",
    name: "日次監査",
    description: "全リポジトリの日次監査",
    cron: "10 14 * * *",
    timezone: JST,
    model: OPUS,
    prompt: "daily-check スキルを順番に実行して。",
    enabled: true,
  },
  {
    id: "daily-retrospective",
    name: "日次振り返り",
    description:
      "1 日の作業で 2 回以上起きた問題を洗い出し、再発を防ぐ対策をコーディネーターに渡す",
    cron: "20 22 * * *",
    timezone: JST,
    model: OPUS,
    prompt: "retrospective スキルを実行して。",
    enabled: true,
  },
  {
    id: "dependency-updates",
    name: "アプデ対応",
    description: "依存更新 PR の確認とマージ・リリース",
    cron: "0 4 * * *",
    timezone: JST,
    model: OPUS,
    prompt:
      "masseaterの個人orgs配下のリポジトリを全て見て、浮いてるPRのチェックやバージョンアップのPRのチェックをしてマージ・リリースまで行う。この時ただ取り込むのではなくそのバージョンの新機能を適切に使用するようにしたり、不要なoverridesの整理まで行うこと。ファイルの編集や実作業にはサブエージェントは使用せず、メインセッションのみで確実に遂行すること。",
    enabled: true,
  },
  {
    id: "integrated-audit",
    name: "定期統合監査",
    description: "統合監査を実行する",
    cron: "40 3,9,15,21 * * *",
    timezone: JST,
    model: OPUS,
    prompt: "integrated-audit スキルを実行して。",
    enabled: true,
  },
  {
    id: "marketplace-install-check",
    name: "marketplace 導入の確認",
    description: "plugin marketplace の導入状態を確かめる",
    cron: "38 4 * * *",
    timezone: JST,
    prompt: "marketplace-install-check スキルを実行して。",
    enabled: true,
  },
  {
    id: "memory-tidy",
    name: "メモリ整理",
    description: "プロジェクトメモリを整理する",
    cron: "9 3,9,15,21 * * *",
    timezone: JST,
    prompt: "memory-tidy スキルを実行して。",
    enabled: true,
  },
  {
    id: "push-idle-threads",
    name: "アイドルスレッド点検",
    description: "止まっているスレッドを全件洗い出し、続けさせるか resolve させる",
    cron: "*/30 * * * *",
    timezone: JST,
    prompt: "push-idle-threads スキルを実行して。",
    enabled: true,
  },
  {
    id: "simplify-mechanisms",
    name: "仕組みのシンプル化",
    description:
      "スキル・検査・定期タスクなどの仕組み全体から、消せるものとまとめられるものを見つける",
    cron: "20 5 * * *",
    timezone: JST,
    model: OPUS,
    prompt: "simplify-mechanisms スキルを実行して。",
    enabled: true,
  },
  {
    id: "smoke-test",
    name: "疎通確認",
    description: "定期タスクの経路が本番で動くかを 1 回だけ確かめる",
    cron: "45 23 * * *",
    timezone: JST,
    prompt:
      "定期タスクの経路の疎通確認。作業はせず、この依頼に reply_to_request で「ok」と返信してスレッドを resolve する。",
    enabled: false,
  },
  {
    id: "weekly-review",
    name: "週次振り返り",
    description: "1 週間の作業を振り返る",
    cron: "54 9 * * 6",
    timezone: JST,
    model: OPUS,
    prompt: "weekly-review スキルを実行して。",
    enabled: true,
  },
];
