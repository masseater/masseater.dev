import type { ScheduleDefinition } from "./schedule-definition.ts";
import { promptOf } from "./schedule-prompt.ts";

const JST = "Asia/Tokyo";
const OPUS = "claude-opus-5-5";

export const SCHEDULES: readonly ScheduleDefinition[] = [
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
      sources: "daily-check スキルが挙げる点検スキルと、それぞれが指す情報源。",
      work: "daily-check スキルを実行する。点検スキルは挙げられた順に実行する。",
      report:
        "日本語 2000 字以内の報告を、このスレッドとコーディネーターに同じ文面で送る。何も見つからなければ 1 行にする。",
      done: "報告を送り、この実行で開いた PR がすべてマージかクローズされ、このスレッドが resolve されている。",
    }),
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
    prompt: promptOf({
      purpose:
        "2 回以上起きた問題を見つけ、3 回目が起きないように対策を 1 つずつコーディネーターに渡す。",
      sources:
        "前回の「日次振り返り」スレッドの開始以降（無ければ直近 24 時間）の、持ち主の発言、main が赤くなった件のスレッドと PR、持ち主の全リポジトリでマージされた PR。",
      work: "retrospective スキルを実行する。",
      report:
        "再発 1 件ごとに、日本語 2000 字以内でコーディネーターに送る。このスレッドには、送った再発か、何も再発しなかったことを 1 行で書く。",
      done: "期間中の再発がすべて対策とともにコーディネーターに届き、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "dependency-updates",
    name: "アプデ対応",
    description: "依存更新 PR の確認とマージ・リリース",
    cron: "0 4 * * *",
    timezone: JST,
    model: OPUS,
    prompt: promptOf({
      purpose:
        "持ち主の個人 org 配下の全リポジトリで、浮いている PR と依存の更新 PR を、マージとリリースまで片付ける。",
      sources: "持ち主の個人 org 配下の全リポジトリの、開いている PR。",
      work: "更新はただ取り込まず、そのバージョンの新機能を適切に使うように書き換え、不要になった overrides を整理する。ファイルの編集や実作業にサブエージェントは使わず、メインセッションだけで確実に進める。",
      report: "マージ・リリースした PR と、残した PR とその理由を、このスレッドに日本語で書く。",
      done: "浮いている PR と更新 PR がすべてマージとリリースを終えるか、残した理由が報告に書かれ、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "integrated-audit",
    name: "定期統合監査",
    description: "統合監査を実行する",
    cron: "40 3,9,15,21 * * *",
    timezone: JST,
    model: OPUS,
    prompt: promptOf({
      purpose:
        "スレッドをまたいだ作業を 1 つの全体として見直し、誤った結論、一部だけの修正、スレッド間の衝突を見つける。",
      sources:
        "「日次監査」スレッドの最新の報告と、前回の監査以降に持ち主の全リポジトリでマージされた PR。",
      work: "integrated-audit スキルを実行する。",
      report:
        "直すことを担当スレッドへの具体的な指示にして、日本語 2000 字以内でコーディネーターに送り、同じ文面をこのスレッドに書く。何も無ければ 1 行にする。",
      done: "直すことがすべてコーディネーターに届き、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "marketplace-install-check",
    name: "marketplace 導入の確認",
    description: "plugin marketplace の導入状態を確かめる",
    cron: "38 4 * * *",
    timezone: JST,
    prompt: promptOf({
      purpose:
        "masseater-skills プラグインを claude.ai のマーケットプレイスから再び入れられるかを確かめ、入れられるなら一時的な回避策を外す。",
      sources:
        "claude.ai アカウントのプラグイン、クラウド環境のセットアップスクリプト、回避策を書いた README とメモリのノート。",
      work: "marketplace-install-check スキルを実行する。",
      report:
        "結果をこのスレッドに 1 行で書く。情報源が読めないときと、どこからも入っていないときだけ、コーディネーターにも 1 行送る。",
      done: "結果の 1 行が書かれ、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "med-db-daily-import",
    name: "メドレー新着の取り込み",
    description: "ニコニコ動画に新しく投稿されたメドレーをメドDBに追加する",
    cron: "23 13 * * *",
    timezone: JST,
    project: "med-db",
    prompt: promptOf({
      purpose: "直近 7 日にニコニコ動画へ投稿されたメドレーを、メドDB にちょうど 1 行ずつ載せる。",
      sources:
        "ニコニコ動画のスナップショット検索 API が返す、メドレーの 4 つのタグに完全一致する直近 7 日の動画と、MCP ポータルの med-db にある登録済みの動画。",
      work: "import-new-medleys スキルを実行する。登録済みの動画には何も書き込まない。",
      report:
        "足した件数と、足すか結び付けた動画の contentId とタイトルを、このスレッドに書く。何も無ければ「新着なし」の 1 行にする。",
      done: "期間中の動画がすべてメドDB にちょうど 1 行ずつあり、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "memory-tidy",
    name: "メモリ整理",
    description: "プロジェクトメモリを整理する",
    cron: "9 3,9,15,21 * * *",
    timezone: JST,
    prompt: promptOf({
      purpose: "持ち主の決まりとその理由を失わずに、プロジェクトメモリをできるだけ短く保つ。",
      sources: "プロジェクトメモリの MEMORY.md と、そこからリンクされたノート。",
      work: "memory-tidy スキルを実行する。",
      report:
        "索引の前後の大きさと、まとめたものと消したものを、このスレッドに 1 行で書く。コーディネーターには送らない。",
      done: "重複、終わった項目、切れたリンク、4 KB を超えるノートが無く、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "push-idle-threads",
    name: "アイドルスレッド点検",
    description: "止まっているスレッドを全件洗い出し、続けさせるか resolve させる",
    cron: "*/30 * * * *",
    timezone: JST,
    prompt: promptOf({
      purpose: "止まっている未 resolve のスレッドをすべて見つけ、続けさせるか resolve させる。",
      sources:
        "プロジェクトの未 resolve のスレッドすべて（next_cursor が無くなるまで）と、それぞれの最新のメッセージ。",
      work: "push-idle-threads スキルを実行する。",
      report:
        "転送か引き継ぎが要るスレッドがあるときだけ、コーディネーターに送る。持ち主には報告しない。",
      done: "未 resolve のスレッドがすべて、作業中、持ち主待ち、起こされる予定のある待ちのどれかにあり、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "security-check",
    name: "セキュリティチェック",
    description: "公開設定、露出、秘密情報、依存の脆弱性を毎日確かめる",
    cron: "20 3 * * *",
    timezone: JST,
    prompt: promptOf({
      purpose:
        "持ち主の全リポジトリと配信しているものに、見えてはいけないものや悪用できる脆弱性が新しく出ていないかを毎日確かめる。",
      sources:
        "プロジェクトメモリの security-check-routine ノートが挙げる情報源（リポジトリの公開設定、露出の検査の直近の実行、コミットされた秘密情報、依存の脆弱性、最新のサプライチェーンの事故と勧告）。",
      work: "ノートの点検を繰り返し、前回から新しく見つかったものだけを拾う。悪用できるもの以外は自分で直さない。",
      report:
        "新しく見つかったものを日本語 2000 字以内でコーディネーターに送り、同じ文面をこのスレッドに書く。何も無ければ 1 行にする。",
      done: "新しく見つかったものがすべてコーディネーターに届き、このスレッドが resolve されている。",
    }),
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
    prompt: promptOf({
      purpose:
        "スキル、検査、定期タスク、フック、ワークフローの全体から、守っているものを失わずに消せるものとまとめられるものを見つける。",
      sources: "main にある各仕組みの今の姿。前回の実行以降に足されたものから先に読む。",
      work: "simplify-mechanisms スキルを実行する。",
      report:
        "見つけたもの（最大 3 件）を 1 件ずつ、日本語 2000 字以内でコーディネーターに送る。このスレッドには、見つけたものか、何も簡単にできなかったことを 1 行で書く。",
      done: "見つけたものがすべて根拠とともにコーディネーターに届き、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
  {
    id: "smoke-test",
    name: "疎通確認",
    description: "定期タスクの経路が本番で動くかを 1 回だけ確かめる",
    cron: "45 23 * * *",
    timezone: JST,
    prompt: promptOf({
      purpose: "定期タスクの経路が本番で動くかを確かめる。",
      sources: "この依頼の本文だけ。",
      work: "作業はしない。",
      report: "この依頼に reply_to_request で「ok」と返信する。",
      done: "返信が送られ、このスレッドが resolve されている。",
    }),
    enabled: false,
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
      work: "weekly-review スキルを実行する。",
      report:
        "記録を書いたら、https://portal.masseater.dev/weeks へのリンクをこのスレッドに 1 行で書く。",
      done: "その週の記録が watashi に書かれ、このスレッドが resolve されている。",
    }),
    enabled: true,
  },
];
