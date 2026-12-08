import type { ScheduleDefinition } from "./schedule-definition.ts";
import { JST } from "./schedule-definition.ts";
import { promptOf } from "./schedule-prompt.ts";

/** @hime5 holon-mcp.collector-schedules.collector-schedules */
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
  },
];
