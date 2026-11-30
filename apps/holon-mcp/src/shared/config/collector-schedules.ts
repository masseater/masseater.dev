import type { ScheduleDefinition } from "./schedule-definition.ts";
import { JST } from "./schedule-definition.ts";
import { promptOf } from "./schedule-prompt.ts";

export const COLLECTOR_SCHEDULES: readonly ScheduleDefinition[] = [
  {
    id: "collect-crd-cases",
    name: "CRD 事例の収集",
    description:
      "@crd_tweet が紹介したレファレンス協同データベースの事例から Claude が面白いと思ったものを、1 件 1 スレッドで調べる",
    cron: "23 21 * * *",
    timezone: JST,
    project: "collector",
    prompt: promptOf({
      purpose:
        "持ち主の知らない分野の話題と、司書の調べ方を、リポジトリ ID 1478096742 の docs/topics/ に毎日足していく。",
      sources:
        "リポジトリ ID 1478096742 の main の docs/crd-cursor.txt が指す投稿より後の @crd_tweet の投稿と、それぞれが指すレファレンス協同データベースの事例。",
      work: "collect-references スキルを実行する。読むのは CRD の振り分けのユースケースで、事例は Claude が面白いと思ったものを選び、件数に上限を設けない。",
      report:
        "この依頼に reply_to_request で、読んだ投稿の数と頼んだスレッドの数を 1 行で返す。前の回の CRD: スレッドが残っていた、または新しい投稿が無かったときは、その旨を 1 行で返す。",
      done: "選んだ事例ごとに 1 スレッドがコーディネーターに頼まれ、docs/crd-cursor.txt が最新の投稿 ID になり、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "collect-references",
    name: "参考収集",
    description: "収集キューの 1 人ごとにスレッドを開き、関連する人を連鎖的に集める",
    cron: "17 * * * *",
    timezone: JST,
    project: "collector",
    prompt: promptOf({
      purpose:
        "美的センスの高い人とその作品を、登録済みの人から連鎖的にたどって途切れずに集め、1 人を 1 スレッドで調べる。",
      sources:
        "リポジトリ ID 1478096742 の非公開リポジトリの main にある docs/queue.md と、このプロジェクトのスレッド一覧。",
      work: "collect-references スキルの振り分けを実行する。キューの 1 人ごとに 1 スレッドをコーディネーターに頼み、自分では調べない。",
      report:
        "頼んだスレッドの数か、前の回が終わっていない・キューが空などで頼まなかった理由を、reply_to_request とこのスレッドに 1 行で書く。",
      done: "キューの全員分のスレッドがコーディネーターに頼まれているか頼まなかった理由が書かれ、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "collect-references-analysis",
    name: "参考収集の作品分析",
    description: "ダウンロード済みの作品を、1 件ごとのスレッドで見て聞いて分析する",
    cron: "41 11 * * *",
    timezone: JST,
    project: "collector",
    prompt: promptOf({
      purpose:
        "持ち主の PC がダウンロードした動画と音楽の作品を、1 件を 1 スレッドで実際に見て聞いて分析する。",
      sources:
        "リポジトリ ID 1478096742 の非公開リポジトリの main にある docs/analysis-queue.md と、このプロジェクトのスレッド一覧。",
      work: "collect-references スキルの作品分析の振り分けを実行する。キューの 1 件ごとに 1 スレッドをコーディネーターに頼み、自分では分析しない。",
      report:
        "頼んだスレッドの数か、前の回が終わっていない・キューが空などで頼まなかった理由を、reply_to_request とこのスレッドに 1 行で書く。",
      done: "キューの全件分のスレッドがコーディネーターに頼まれているか頼まなかった理由が書かれ、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "collect-references-new-works",
    name: "参考収集の新作確認",
    description: "登録済みの人の新作を、1 人ごとのスレッドで確かめる",
    cron: "52 3 * * 1",
    timezone: JST,
    project: "collector",
    prompt: promptOf({
      purpose: "登録済みの人の新しい作品を、1 人を 1 スレッドで確かめて足す。",
      sources:
        "リポジトリ ID 1478096742 の非公開リポジトリの main にある docs/people/ と、このプロジェクトのスレッド一覧。",
      work: "collect-references スキルの新作確認の振り分けを実行する。登録済みの 1 人ごとに 1 スレッドをコーディネーターに頼み、自分では調べない。",
      report:
        "頼んだスレッドの数か、頼まなかった理由を、reply_to_request とこのスレッドに 1 行で書く。",
      done: "登録済みの全員分のスレッドがコーディネーターに頼まれているか頼まなかった理由が書かれ、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
];
