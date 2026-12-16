---
title: "Antigravity のリモート VM"
description: "Google Antigravity の Remote Agents
  が会話ごとに割り当てるクラウド実行環境。分離の境界、プロジェクトとの共有範囲、実測の計算資源をまとめる。"
tags:
  - "Google"
  - "Antigravity"
  - "仮想マシン"
  - "クラウド実行環境"
  - "AI エージェント"
published: true
infobox:
  - label: "開発元"
    value: "Google"
  - label: "対象機能"
    value: "Antigravity Remote Agents"
  - label: "OS"
    value: "Ubuntu 24.04（Linux 6.18、KVM）"
  - label: "分離単位"
    value: "会話ごとに 1 台"
  - label: "実測スペック"
    value: "4 vCPU / メモリ上限 15.13 GiB / Swap 8 GiB / ディスク 98 GiB"
  - label: "URL"
    value: "antigravity.google/docs/remote-agents/"
    href: "https://antigravity.google/docs/remote-agents/"
---

Antigravity のリモート VM は、[Google Antigravity](/google-antigravity) の Remote Agents がエージェントのセッションとツールを実行するために Google のクラウド上へ割り当てる仮想マシンである[^remote-agents]。

手元の端末で動かす [Remote Control](/antigravity-remote-control) や SSH 接続とは異なり、ローカル端末を閉じたりスリープさせたりしてもクラウド側で処理が続く[^remote-agents]。

## 会話ごとの分離とライフサイクル

新しいリモート会話は毎回フレッシュな環境で起動する[^remote-agents]。同じプロジェクトに属する複数の会話を同時に動かしても、VM は会話ごとに 1 台ずつ割り当てられ、他の会話とファイルやプロセスを共有しない。

会話が一時停止している間は VM のファイルと実行中プロセスがそのまま保持され、再開時に元の状態へ戻る。同一の VM を共有するのは、同じ会話の中で起動したサブエージェントや `/swarm` のワーカーに限られる[^remote-agents]。

実機で起動時刻とファイルの更新時刻を確かめると、カーネル自体はあらかじめ起動したウォーム VM（KVM 上の Linux 6.18）から割り当てられる。そのうえで、会話が始まる直前の約 20 秒間に接続リポジトリの clone とプロジェクトのセットアップスクリプト（VM のホーム直下の `env-setup.sh`）が実行される。会話の成果物ディレクトリやアップロード領域にも、その会話に属するファイルしか置かれない。

## 共有される範囲と独立する範囲

同じプロジェクトに複数会話が並ぶと VM を共有しているように見えやすいが、実行環境そのものは独立しており、共有されるのは起動時に配られる設定と VM 外のリソースだけである。

| 区分                         | 対象                                                                                                                                                          | 挙動                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 会話ごとに独立               | VM の CPU・メモリ・ディスク、クローン済みリポジトリのローカル変更、実行中プロセス、ビルドキャッシュ                                                           | 他の会話と一切干渉しない                                                                                      |
| 起動時にプロジェクトから配布 | 接続 GitHub リポジトリ一覧、Google Drive リソース、アップロード済みファイル（VM のホーム直下の `upload`）、`env-setup.sh`、環境変数・ネットワークシークレット | 同じプロジェクトの全会話へ起動時に配られるが、実行中のファイル編集は互いに独立する[^remote-agents][^projects] |
| アカウント単位で配布         | `~/.gemini` のルールや個人スキル、接続済みプラグイン                                                                                                          | アカウント内のリモート会話へ自動で読み込まれる[^remote-agents]                                                |
| VM の外で競合しうるもの      | GitHub の同じブランチへの push、同じ Issue・PR の同時更新、外部 API のレート制限、アカウント共通のモデル利用枠                                                | 別 VM でも同じ外部先を触れば競合する                                                                          |

## 認証情報と外部通信

リモート環境で使う認証情報は、用途に応じて 2 種類に分かれている[^remote-agents]。

- ネットワークシークレットは VM 内部へ生の値を渡さず、プロキシが許可先ホストへの外向き HTTP 通信時にヘッダーやトークンを差し替える。
- 環境変数は VM 内のシェル環境変数としてそのまま参照できる。

OAuth プラグインのトークンもプロキシ経由で扱われ、VM 内にはダミーのトークンファイルだけが置かれる。

## 実測の計算資源と制約

2026年12月時点で割り当てられたリモート VM の実測スペックと既定の上限は次の通りである。

| 項目           | 実測値・既定値                                                                                                                         | 運用上の注意点                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| CPU            | 4 vCPU（Intel Xeon 2.30GHz、KVM）                                                                                                      | CPU バウンドな処理は 4 並列を超えると切り替えコストが増える                   |
| メモリ         | 物理 15.6 GiB、`cmdlauncher.slice` の cgroup `memory.max` 15.13 GiB                                                                    | `memory.high` による事前スロットリングがない                                  |
| スワップ       | 8.0 GiB（`/overlay/swapfile`、`vm.swappiness=10`）                                                                                     | スワップへ入ると I/O 待ちで急激に遅くなる                                     |
| OOM 挙動       | `systemd-oomd`・`earlyoom` なし、`memory.oom.group=0`                                                                                  | 上限へ達するとカーネル OOM killer が単一プロセスを終了コード 137 で落とす     |
| ディスク       | `/dev/vda` 98 GiB 上の `overlayfs`（初期空き約 84〜85 GiB）、`/dev/shm` 7.9 GiB                                                        | `/overlay/swapfile` と各リポジトリの依存・ビルド成果物が同じ領域を使う        |
| ネットワーク   | VM 専用 NIC（`enp0s3`、`192.168.0.2/30`）                                                                                              | 外部通信はホスト側プロキシを通る                                              |
| FD・inotify    | `ulimit -Sn` 1024（ハード上限 4096）、`fs.inotify.max_user_instances` 128                                                              | 多数のファイルを開くツールや watch の放置で `EMFILE` や `ENOSPC` を踏みやすい |
| 既定ツール設定 | `NODE_OPTIONS=--max-old-space-size=6144`、`GOMEMLIMIT=4GiB`、`VP_RUN_CONCURRENCY_LIMIT=1`、Cargo は `incremental = false`・`debug = 0` | Node プロセスを複数並行させると 15.13 GiB の上限を超えやすい                  |

[^remote-agents]: Google Antigravity Docs「[Remote Agents](https://antigravity.google/docs/remote-agents/)」。2026年12月16日に閲覧。

[^projects]: Google Antigravity Docs「[Projects](https://antigravity.google/docs/projects/)」。2026年12月16日に閲覧。
