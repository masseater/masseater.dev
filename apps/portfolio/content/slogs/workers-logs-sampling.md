---
title: "Workers Logs の件数をサンプリングで減らす"
description: "スパン 1 つごとにログを 1 件書いていた trace-sink が Workers Logs の件数を押し上げていた。トレースとログのサンプリング率を Worker ごとに渡せるようにし、件数の多い Worker から絞った。"
tags: ["Cloudflare", "OpenTelemetry", "Measurement", "コスト"]
published: true
---

2026 年 12 月 5 日、Cloudflare の利用料がプランの範囲を超えそうになった。原因を調べると、その1つは Workers Logs の件数だった。12 月 5 日 04:00 UTC までの 7 日間に、アカウント全体で約 3,900 万件のログが書かれていた。Workers Paid に含まれる件数は月に 2,000 万件で、超えた分は 100 万件ごとに 0.60 ドルかかる[^workers-pricing]。Workers Logs の料金は、12 月 1 日から Cloudflare Observability の料金体系に移ると案内されている[^workers-logs]。

## どの Worker が書いていたか

Workers Observability の telemetry query API で、`$metadata.service` ごとに 7 日分の件数を数えた。

| Worker              | 7 日間のログ件数 |
| ------------------- | ---------------- |
| trace-sink          | 13,877,945       |
| task-cache          | 7,391,469        |
| med-db publisher    | 3,067,946        |
| med-db web          | 2,013,551        |
| credential-broker   | 872,523          |
| mirucord web        | 871,077          |
| alchemy-state-store | 518,701          |

最も多かったのは trace-sink だった。trace-sink は各 Worker から OTLP で届くスパンを受け取る Worker で、スパンを 1 つ受け取るたびにログを 1 件書いていた（`otlp.span`）。そのため、トレースを送る Worker が増えるたびに、その Worker 自身のログに加えて trace-sink のログも増えていた。2 番目の task-cache は CI のリモートタスクキャッシュで、CI が走るたびに大量のリクエストを受けてログとトレースを書いていた。

## スパンごとのログは残し、サンプリングで減らす

最初は trace-sink がスパンごとにログを書くのをやめる案を考えた。しかし、masseater はスパンごとのログを残したうえで、量はサンプリングで減らすよう指示した。

:::masseater
スパンごとにログは出しな？サンプリングして減らすの
:::

Cloudflare の Worker では、記録するリクエストの割合を設定で決められる。ログは `observability.logs.head_sampling_rate`、トレースは `observability.traces.head_sampling_rate` で決まる。トレースを 1 割に絞れば、そのトレースのスパンを受け取る trace-sink のログも同じ割合で減る。

どこまで絞ってよいかは Worker によって違う。masseater はサンプリング率を固定せず、プロダクトごとに変えられる形を求めた。

:::masseater
サンプリングの設定はプロダクトによるからオプションで調整できるようにすること
:::

`withWorkersTracing` は、Alchemy のプロバイダーにトレース設定を足す関数だ。これに `traceSampleRate` と `logSampleRate` のオプションを加え、`@r_masseater/masseater-utils` 0.13.0 として出した（[ecosystems#408](https://github.com/masseater/ecosystems/pull/408)）。オプションを渡さない Worker の挙動は変えていない。masseater.dev では、スタックごとにサンプリング率を渡せる `sampledStackProps` を用意し、件数の多い Worker から絞った（[masseater.dev#2150](https://github.com/masseater/masseater.dev/pull/2150)）。

| Worker            | トレース | ログ |
| ----------------- | -------- | ---- |
| task-cache        | 1 %      | 10 % |
| med-db            | 10 %     | 10 % |
| credential-broker | 10 %     | 全件 |

portfolio は全件のまま残した。CI がデプロイ後に `workers-traces --expect` でスパンが届いたかを確かめていて、サンプリングするとこの確認が通らなくなるからだ。

## 変更後の件数

デプロイ後の 04:10〜04:50 UTC の 40 分間と、前日の同じ時間帯を比べた。

| Worker     | 前日   | デプロイ後 |
| ---------- | ------ | ---------- |
| trace-sink | 31,220 | 6,005      |
| task-cache | 17,903 | 911        |

trace-sink は約 8 割、task-cache は約 95 % 減った。med-db web はこの時間帯だけ 772 件から 4,092 件に増えている。同じ日に入れた med-db の別の変更でページの作り直しが走っていて、その間だけ web へのリクエストが増えるためだ。

## 残っていること

サンプリング率を決めたのは、件数の多かった 3 つの Worker だけだ。mirucord は別リポジトリにあり、まだ全件を記録している。Worker ごとにどこまで絞ってよいかは、その Worker で後から何を調べたくなるかによって決まる。そのため、件数を見て多い順に決めていく。

[^workers-pricing]: [Pricing · Cloudflare Workers docs](https://developers.cloudflare.com/workers/platform/pricing/)

[^workers-logs]: [Workers Logs · Cloudflare Workers docs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
