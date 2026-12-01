---
title: "Claude Code のクラウド環境の環境変数"
description: "Anthropic のクラウドで動く Claude Code
  のセッションに入っている環境変数の一覧。公式ドキュメントに載っているかを1つずつ照らし合わせた。"
tags:
  - "Claude Code"
  - "環境変数"
  - "クラウド"
published: true
infobox:
  - label: "対象"
    value: "Claude Code のクラウドのセッション"
  - label: "Claude Code の版"
    value: "2.1.332"
  - label: "変数の数"
    value: "225"
  - label: "公式の一覧に行あり"
    value: "41"
  - label: "公式に名前だけ出る"
    value: "20"
  - label: "記載なし"
    value: "164"
  - label: "公式の一覧"
    value: "Environment variables"
    href: "https://code.claude.com/docs/en/env-vars"
---

Claude Code のクラウド環境の環境変数は、Anthropic のクラウドで動く [Claude Code](/claude-code) のセッションに、起動した時点で入っている環境変数である。225 個のうち、公式の環境変数の一覧に行があるのは 41 個で、20 個は公式ドキュメントの本文に名前が出るだけ、164 個はどこにも記載がない。

## 調べた範囲

2026年12月1日（日本時間）に、同じプロジェクトの2つのセッションで `env` の名前を集めた。1つはプロジェクト全体を受け持つオーケストレーターのセッション、もう1つは個別の作業を受け持つスレッドのセッションである。値は記録せず、値の形だけを見た。トークン、ID、メールアドレス、方針の文章を含む値もあるため、この記事には値を書かない。

`claude --version` は 2.1.332 を返した。一方で環境変数 `CLAUDE_CODE_VERSION` の値は 2.1.42 で、本体の版と一致しない。

公式ドキュメントとの照合は、環境変数の一覧のページ[^env-vars]を最後の行まで読んで行い、プロキシ[^network]、セットアップ[^setup]、トラブルシューティング[^troubleshooting]、MCP[^mcp]、CLI[^cli]、クラウドのセッション[^web]のページで補った。表の「公式ドキュメント」の列は次の3つで書き分ける。

- 環境変数の一覧の表にその変数の行があるものは「あり」と書く。
- 一覧の表に行はないが、ドキュメントの本文に名前が出るものは「言及のみ」と書く。
- どのページにも名前が出ないものは「なし」と書く。

`CCR_*` で始まる基盤の変数 24 個は、1つも記載がない。記載のない Claude Code とクラウドの基盤の変数 98 個のうち 27 個は、`claude` の実行ファイルの中に名前の文字列がなく、表に「本体に名前なし」と書いた。本体ではなく、セッションを起動するランナー、プロキシ、フックなどの別のプロセスが読む変数とみられる。

クラウドのセッションに特有の扱いが書かれた変数もある。`CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` はクラウドの側が値を決めて利用者の設定を上書きし、`NODE_EXTRA_CA_CERTS` は settings の `env` から渡した値をクラウドのセッションでは無視する[^web][^network]。

## 一覧

名前の順に並べた。範囲の列は、その変数がどちらのセッションにあったかを示す。

| 名前                                                | 値の形         | 役割                                                                                           | 公式ドキュメント                    | 範囲               |
| --------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------ |
| `AI_AGENT`                                          | 文字列         | 動いているエージェントの名前とバージョンを、ほかのツールに知らせる文字列                       | なし                                | 両方               |
| `ANGLE_FEATURE_OVERRIDES_ENABLED`                   | 文字列         | Chromium のグラフィックス層 ANGLE の機能の上書き                                               | なし                                | 両方               |
| `ANTHROPIC_BASE_URL`                                | URL            | API の宛先を差し替え、プロキシやゲートウェイを通す                                             | あり[^env-vars]                     | 両方               |
| `API_TIMEOUT_MS`                                    | 数値           | API リクエスト1回が応答ヘッダーを受け取るまでの制限時間（ミリ秒）                              | あり[^env-vars]                     | 両方               |
| `AUTOPATCH_ENABLE_ASIMOV`                           | 真偽値         | 名前から役割は読めない                                                                         | なし                                | 両方               |
| `AWS_ACCESS_KEY_ID`                                 | 秘密の文字列   | AWS のアクセスキー ID                                                                          | なし                                | 両方               |
| `AWS_CA_BUNDLE`                                     | パス           | AWS の SDK と CLI が信頼する CA の束                                                           | なし                                | 両方               |
| `AWS_SECRET_ACCESS_KEY`                             | 秘密の文字列   | AWS のシークレットアクセスキー                                                                 | 言及のみ[^env-vars]                 | 両方               |
| `BUN_FEATURE_FLAG_DISABLE_STANDALONE_MADVISE`       | 真偽値         | Bun の単体実行ファイルのメモリの扱いを変える                                                   | なし                                | 両方               |
| `BUN_INSTALL`                                       | パス           | Bun の置き場所                                                                                 | なし                                | 両方               |
| `BUN_OPTIONS`                                       | 文字列         | Bun の起動オプション（メモリを抑える）                                                         | なし                                | 両方               |
| `BUN_TLS_EXTRA_DISTRUSTED_KEYS`                     | 秘密の文字列   | Bun が信頼しない証明書の鍵                                                                     | なし                                | 両方               |
| `CARGO_HTTP_CAINFO`                                 | パス           | Cargo が信頼する CA の束                                                                       | なし                                | 両方               |
| `CCR_AGENT_PROXY_CA_WATCH_ENABLED`                  | 真偽値         | エージェント用プロキシの CA 証明書の入れ替わりを見張る                                         | なし                                | 両方               |
| `CCR_AGENT_PROXY_ENABLED`                           | 真偽値         | 外向きの通信を中継するエージェント用プロキシを使う                                             | なし                                | 両方               |
| `CCR_ASYNC_FIRST_HEARTBEAT`                         | 真偽値         | 最初の生存の信号を非同期で送る                                                                 | なし（本体に名前なし）              | スレッド           |
| `CCR_ASYNC_REGISTER_WORKER`                         | 真偽値         | ワーカーの登録を非同期にする                                                                   | なし（本体に名前なし）              | スレッド           |
| `CCR_AUTO_MODE_ALLOW`                               | JSON           | auto mode の分類器に渡す、許す操作の規則                                                       | なし                                | 両方               |
| `CCR_AUTO_MODE_ENVIRONMENT`                         | JSON           | auto mode の分類器に渡す、環境の説明                                                           | なし                                | 両方               |
| `CCR_AUTO_MODE_SOFT_DENY`                           | JSON           | auto mode の分類器に渡す、確認に回す操作の規則                                                 | なし                                | 両方               |
| `CCR_AUTO_MODE_USER_ENV_KEYS_FACT`                  | 真偽値         | 利用者が設定した環境変数の名前を auto mode に伝える                                            | なし（本体に名前なし）              | 両方               |
| `CCR_DIAG_FLUSH_INTERVAL_S`                         | 数値           | 診断の情報を送り出す間隔（秒）                                                                 | なし（本体に名前なし）              | スレッド           |
| `CCR_EGRESS_GATEWAY_ENABLED`                        | 真偽値         | 外向きの通信のゲートウェイを使う                                                               | なし                                | 両方               |
| `CCR_ENABLE_TRACING`                                | 真偽値         | トレースを取る                                                                                 | なし（本体に名前なし）              | 両方               |
| `CCR_OPUS_REMINDER_HOOK_BODY`                       | 文字列         | フックが毎ターン差し込む注意書きの本文                                                         | なし（本体に名前なし）              | 両方               |
| `CCR_OTLP_METRICS_INTERVAL_S`                       | 数値           | OTLP でメトリクスを送る間隔（秒）                                                              | なし（本体に名前なし）              | 両方               |
| `CCR_PERMISSION_ASK_TOOLS`                          | 文字列         | auto mode でも利用者に確認するツールの名前                                                     | なし（本体に名前なし）              | 両方               |
| `CCR_PRELOAD_CLAUDE`                                | 真偽値         | claude を前もって読み込んでおく                                                                | なし（本体に名前なし）              | スレッド           |
| `CCR_REPLY_STOP_HOOK_HOLDING_TOOL`                  | 文字列         | 返信を見張るフックで、保留の扱いになるツール                                                   | なし（本体に名前なし）              | 両方               |
| `CCR_REPLY_STOP_HOOK_LOCAL_CAP`                     | 数値           | 返信を見張るフックが続けて止める回数の上限                                                     | なし（本体に名前なし）              | 両方               |
| `CCR_REPLY_STOP_HOOK_REASON`                        | 文字列         | 返信を見張るフックが止めるときに示す文                                                         | なし（本体に名前なし）              | 両方               |
| `CCR_REPLY_STOP_HOOK_STATUS_TOOL`                   | 文字列         | 返信を見張るフックで、進み具合の報告になるツール                                               | なし（本体に名前なし）              | スレッド           |
| `CCR_REPLY_STOP_HOOK_TERMINAL_TOOLS`                | 文字列         | 返信を見張るフックで、ターンを終えてよいツール                                                 | なし（本体に名前なし）              | 両方               |
| `CCR_SESSION_PROFILE`                               | JSON           | セッションのプロファイル                                                                       | なし                                | 両方               |
| `CCR_SETTINGS_JSON_OVERLAY`                         | JSON           | settings.json に重ねる設定（有効なプラグインなど）                                             | なし（本体に名前なし）              | 両方               |
| `CCR_SPAWN_TIMESTAMP_MS`                            | 数値           | セッションを起動した時刻（ミリ秒）                                                             | なし                                | スレッド           |
| `CCR_UPSTREAM_PROXY_ENABLED`                        | 真偽値         | 上流のプロキシを使う                                                                           | なし                                | 両方               |
| `CLAUDECODE`                                        | 真偽値         | Claude Code が起動したサブプロセスに付く印                                                     | あり[^env-vars]                     | 両方               |
| `CLAUDE_ADDITIONAL_DIRECTORIES`                     | パス           | 作業ディレクトリのほかに読めるディレクトリ                                                     | なし（本体に名前なし）              | 両方               |
| `CLAUDE_AFTER_LAST_COMPACT`                         | 真偽値         | 直近の圧縮より後だけを扱う指定                                                                 | なし                                | 両方               |
| `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE`                   | 数値           | 自動圧縮を始める割合。クラウドのセッションでは環境の側が設定し、利用者の値は上書きされる       | あり[^env-vars][^web]               | 両方               |
| `CLAUDE_AUTO_BACKGROUND_TASKS`                      | 真偽値         | 長く動くサブエージェントを自動でバックグラウンドに移す                                         | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_ACCOUNT_UUID`                          | ID             | アカウントの UUID                                                                              | なし                                | 両方               |
| `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD`      | 真偽値         | `--add-dir` で足したディレクトリの CLAUDE.md も読む                                            | あり[^env-vars]                     | スレッド           |
| `CLAUDE_CODE_ARTIFACT_ASSETS`                       | 真偽値         | Artifact の資産の置き場を使う                                                                  | なし                                | スレッド           |
| `CLAUDE_CODE_ARTIFACT_DB`                           | 真偽値         | Artifact の共有データベースを使う                                                              | なし                                | スレッド           |
| `CLAUDE_CODE_ARTIFACT_MULTI_FILE`                   | 真偽値         | 複数のファイルからなる Artifact を使う                                                         | なし                                | スレッド           |
| `CLAUDE_CODE_ARTIFACT_TYPES`                        | 真偽値         | Artifact の種類（型）を使う                                                                    | なし                                | スレッド           |
| `CLAUDE_CODE_ARTIFACT_TYPE_CATALOG`                 | 真偽値         | Artifact の種類の一覧を使う                                                                    | なし                                | スレッド           |
| `CLAUDE_CODE_ARTIFACT_TYPE_CLOUD_CREATE`            | 真偽値         | クラウドで種類から Artifact を作る                                                             | なし                                | スレッド           |
| `CLAUDE_CODE_AUTOMODE_PLUS_PLUS`                    | 真偽値         | auto mode の拡張版の切り替え                                                                   | なし（本体に名前なし）              | 両方               |
| `CLAUDE_CODE_AUTO_COMPACT_WINDOW`                   | 数値           | 自動圧縮の窓の大きさ（トークン数）                                                             | あり[^env-vars][^web]               | 両方               |
| `CLAUDE_CODE_AUTO_MODE_EXTERNAL_PERMISSIONS`        | 真偽値         | auto mode で外部の許可判定を使うか                                                             | なし                                | 両方               |
| `CLAUDE_CODE_AUTO_MODE_HARDENED_MODELS`             | 文字列         | auto mode で強化した扱いをするモデルの名前のパターン                                           | なし（本体に名前なし）              | 両方               |
| `CLAUDE_CODE_AUTO_MODE_TIER`                        | 文字列         | auto mode の厳しさの段階                                                                       | なし                                | 両方               |
| `CLAUDE_CODE_BG_TASKS_REPORT_RUNNING`               | 真偽値         | バックグラウンドの作業が残っている間、ターンの終わりに実行中と報告する                         | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_CCR_EVENT_FLUSH_POLICY`                | JSON           | クラウドへイベントを送り出す方針                                                               | なし                                | スレッド           |
| `CLAUDE_CODE_CCR_SURFACE`                           | 文字列         | どの画面からクラウドのセッションを使っているか                                                 | なし                                | 両方               |
| `CLAUDE_CODE_CHILD_NOTES_DIR`                       | パス           | 子のセッションの記録を置くディレクトリ                                                         | なし                                | 両方               |
| `CLAUDE_CODE_CHILD_SESSION`                         | 真偽値         | ツールやフックが起動したサブプロセスに付く印                                                   | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_CHROME_SIDE_PANEL`                     | 真偽値         | Chrome のサイドパネルとの連携の切り替え                                                        | なし                                | 両方               |
| `CLAUDE_CODE_CONTAINER_ID`                          | 文字列         | コンテナの ID                                                                                  | なし                                | 両方               |
| `CLAUDE_CODE_COORDINATOR_EXTRA_TOOLS`               | 文字列         | コーディネーター（オーケストレーター）に追加で渡すツールの名前                                 | なし                                | 両方               |
| `CLAUDE_CODE_DEBUG`                                 | 真偽値         | デバッグの出力を有効にする                                                                     | なし（本体に名前なし）              | 両方               |
| `CLAUDE_CODE_DIAGNOSTICS_FILE`                      | パス           | 診断ログの書き出し先                                                                           | なし                                | 両方               |
| `CLAUDE_CODE_DISABLE_BUILTIN_ANTMCP`                | 真偽値         | 組み込みの Anthropic 製 MCP サーバーを使わない                                                 | なし（本体に名前なし）              | 両方               |
| `CLAUDE_CODE_DISABLE_FAST_MODE`                     | 真偽値         | fast mode を使わない                                                                           | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_DISABLE_GIT_INSTRUCTIONS`              | 未取得         | 組み込みのコミットと PR の指示、git status の取り込みを外す                                    | あり[^env-vars]                     | オーケストレーター |
| `CLAUDE_CODE_DISABLE_MCP_TASK_BACKGROUND`           | 真偽値         | MCP のタスクをバックグラウンドに移す動きを止める                                               | あり[^env-vars]                     | スレッド           |
| `CLAUDE_CODE_DISABLE_REFUSAL_FALLBACK`              | 未取得         | 安全分類器に引っかかったときの、モデルの自動切り替えを止める                                   | あり[^env-vars]                     | オーケストレーター |
| `CLAUDE_CODE_ELEGANT_MEADOW`                        | 真偽値         | 内部のコード名の機能フラグ。名前から役割は読めない                                             | なし                                | 両方               |
| `CLAUDE_CODE_ENABLE_APPEND_SUBAGENT_PROMPT`         | 真偽値         | サブエージェントのプロンプトへの追記を有効にする                                               | なし                                | スレッド           |
| `CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION`              | 真偽値         | プロンプトの候補の表示を切り替える                                                             | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_ENABLE_REMOTE_RECAP`                   | 真偽値         | クラウドのセッションでの要約（recap）の切り替え                                                | なし                                | 両方               |
| `CLAUDE_CODE_ENTRYPOINT`                            | 文字列         | 起動元の種類                                                                                   | なし                                | 両方               |
| `CLAUDE_CODE_ENVIRONMENT_RUNNER_VERSION`            | 文字列         | 環境を動かすランナーのリリース名                                                               | なし                                | スレッド           |
| `CLAUDE_CODE_EXECPATH`                              | パス           | claude の実行ファイルの場所                                                                    | なし                                | 両方               |
| `CLAUDE_CODE_GZIP_REQUEST_BODIES`                   | 真偽値         | API、テレメトリ、Artifact のリクエスト本文を gzip で送る                                       | あり[^env-vars][^network]           | 両方               |
| `CLAUDE_CODE_HIDE_REPLY_SERVER_NAME`                | 真偽値         | 返信のツールでサーバー名を隠す                                                                 | なし                                | 両方               |
| `CLAUDE_CODE_HIDE_SETTINGS_HINT`                    | 真偽値         | 設定の案内を表示しない                                                                         | なし                                | 両方               |
| `CLAUDE_CODE_IGNORE_PERSISTED_TRUST`                | 未取得         | 保存されたフォルダーの信頼を無視する                                                           | なし                                | オーケストレーター |
| `CLAUDE_CODE_INCLUDE_PARTIAL_MESSAGES`              | 真偽値         | 生成の途中のメッセージも出力に含める                                                           | なし                                | 両方               |
| `CLAUDE_CODE_JIT_POLICY_AFTER_STARTUP`              | 数値           | 起動の後で遅れて読み込む方針の設定                                                             | なし                                | 両方               |
| `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`              | 数値           | サブエージェントの入れ子の深さの上限                                                           | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_MCP_ALWAYS_LOAD_JOIN_BEFORE_INPUT`     | 真偽値         | 最初の入力の前に MCP の読み込みを待つ                                                          | なし                                | スレッド           |
| `CLAUDE_CODE_MCP_NO_REDIAL_AFTER_POLICY_REFUSAL`    | 真偽値         | ポリシーで拒否された MCP サーバーに接続し直さない                                              | なし                                | スレッド           |
| `CLAUDE_CODE_MCP_SERVE_TOOL_OUTPUT`                 | 未取得         | MCP のツールの出力を配る仕組みの切り替え                                                       | なし                                | オーケストレーター |
| `CLAUDE_CODE_MESSAGING_SOCKET`                      | パス           | セッションの受信箱のソケットの場所。Claude Code が設定する                                     | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_MESSAGING_TOKEN`                       | 秘密の文字列   | 受信箱のソケットに使うセッションごとのトークン                                                 | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_ORGANIZATION_UUID`                     | ID             | 組織の UUID                                                                                    | なし                                | 両方               |
| `CLAUDE_CODE_PLUGIN_SEED_DIR`                       | パス           | 読み取り専用のプラグインの種ディレクトリ。コンテナのイメージ向け                               | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_POST_FOR_SESSION_INGRESS_V2`           | 真偽値         | セッションの取り込み（ingress）の新しい方式で送る                                              | なし（本体に名前なし）              | 両方               |
| `CLAUDE_CODE_POST_TURN_MEMORY`                      | 真偽値         | ターンの後にメモリを書く仕組みを有効にする                                                     | なし                                | 両方               |
| `CLAUDE_CODE_POST_TURN_MEMORY_CONFIG`               | JSON           | ターンの後のメモリの設定                                                                       | なし                                | 両方               |
| `CLAUDE_CODE_PROVIDER_MANAGED_BY_HOST`              | 真偽値         | 接続先をホストが管理し、利用者の経路とモデルの上書きを無視する                                 | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_PROXY_RESOLVES_HOSTS`                  | 真偽値         | ホスト名の解決を手元でせず、プロキシに任せる                                                   | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_REMOTE`                                | 真偽値         | クラウドのセッションで `true` になる                                                           | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_REMOTE_ENVIRONMENT_TYPE`               | 文字列         | クラウド環境の種類                                                                             | なし                                | 両方               |
| `CLAUDE_CODE_REMOTE_HERMETIC_MODE`                  | 真偽値         | 外部から切り離して動かすかどうか                                                               | なし                                | 両方               |
| `CLAUDE_CODE_REMOTE_SDK_URL`                        | URL            | クラウドのセッションの API の URL                                                              | なし                                | スレッド           |
| `CLAUDE_CODE_REMOTE_SEND_KEEPALIVES`                | 真偽値         | 接続を保つための信号を送る                                                                     | なし                                | 両方               |
| `CLAUDE_CODE_REMOTE_SESSION_ID`                     | 文字列         | クラウドのセッションの ID                                                                      | あり[^env-vars]                     | スレッド           |
| `CLAUDE_CODE_REQUIRED_PLUGINS_HOLD`                 | 真偽値         | 必須のプラグインが揃うまで始めない                                                             | なし                                | 両方               |
| `CLAUDE_CODE_RETRY_WATCHDOG`                        | 真偽値         | 人がいないセッションで、429 と 529 の容量エラーを再試行し続ける                                | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_RETRY_WATCHDOG_USAGE_LIMIT_RECHECK_MS` | 数値           | 利用の上限に当たったとき、上限を確かめ直す間隔                                                 | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_SESSION_ATTENDED`                      | 真偽値         | 人が見ているセッションかどうか                                                                 | なし                                | 両方               |
| `CLAUDE_CODE_SESSION_ID`                            | ID             | いまのセッションの ID。Bash やフックのサブプロセスに渡る                                       | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_SILENT_TURN_REMINDER`                  | 真偽値         | 何も送らずに終わったターンへの注意の切り替え                                                   | なし                                | スレッド           |
| `CLAUDE_CODE_SKILL_PROPOSALS`                       | 未取得         | スキルの提案の切り替え                                                                         | なし                                | オーケストレーター |
| `CLAUDE_CODE_SUPPRESS_SESSION_ATTRIBUTION`          | 真偽値         | セッションへの帰属の表示を出さない                                                             | なし                                | 両方               |
| `CLAUDE_CODE_SYNC_PLUGINS`                          | 真偽値         | プラグインをアカウントと同期する                                                               | なし                                | 両方               |
| `CLAUDE_CODE_SYNC_PLUGINS_DOWNLOAD_CONCURRENCY`     | 未取得         | プラグインを同期するときの同時ダウンロード数                                                   | なし                                | オーケストレーター |
| `CLAUDE_CODE_SYNC_PLUGIN_INSTALL`                   | 真偽値         | 同期したプラグインを入れ終えてから始める                                                       | あり[^env-vars]                     | スレッド           |
| `CLAUDE_CODE_SYNC_PLUGIN_INSTALL_TIMEOUT_MS`        | 数値           | プラグインを入れ終えるのを待つ時間の上限                                                       | あり[^env-vars]                     | スレッド           |
| `CLAUDE_CODE_SYNC_SESSION_REFS`                     | 真偽値         | セッションの参照を同期する                                                                     | なし                                | 両方               |
| `CLAUDE_CODE_SYNC_SKILLS`                           | 真偽値         | スキルを同期する                                                                               | あり[^env-vars]                     | 両方               |
| `CLAUDE_CODE_TEE_SDK_STDOUT`                        | 真偽値         | SDK の標準出力を写して残す                                                                     | なし                                | スレッド           |
| `CLAUDE_CODE_TERMINAL_MCP_TOOLS`                    | 文字列         | ターンを終えてよい MCP ツールの名前                                                            | なし                                | 両方               |
| `CLAUDE_CODE_USER_EMAIL`                            | メールアドレス | 利用者のメールアドレス                                                                         | なし                                | スレッド           |
| `CLAUDE_CODE_USE_CCR_V2`                            | 真偽値         | クラウドの実行基盤（CCR）の第2版を使う                                                         | なし                                | スレッド           |
| `CLAUDE_CODE_VERSION`                               | 版の番号       | バージョン番号の文字列。値は 2.1.42 で、本体の 2.1.332 と一致しない                            | なし                                | 両方               |
| `CLAUDE_CODE_WEBFETCH_USE_CCR_PROXY`                | 真偽値         | WebFetch をクラウドの側のプロキシから送る                                                      | なし                                | スレッド           |
| `CLAUDE_CODE_WEBSEARCH_USE_CCR_PROXY`               | 真偽値         | WebSearch をクラウドの側のプロキシから送る                                                     | なし                                | スレッド           |
| `CLAUDE_CODE_WORKER_EPOCH`                          | 数値           | ワーカーの世代の番号                                                                           | なし                                | スレッド           |
| `CLAUDE_COWORK_MEMORY_PATH_OVERRIDE`                | パス           | メモリの置き場所の上書き                                                                       | なし                                | 両方               |
| `CLAUDE_EFFORT`                                     | 文字列         | 推論の努力の段階                                                                               | あり[^env-vars]                     | 両方               |
| `CLAUDE_ENABLE_STREAM_WATCHDOG`                     | 真偽値         | 応答のストリームが止まったのを見張る仕組みを、強制的に入れるか切る                             | あり[^env-vars][^network]           | 両方               |
| `CLAUDE_MEMORY_STORES`                              | JSON           | 使うメモリの保存先の一覧                                                                       | なし                                | 両方               |
| `CLAUDE_PID`                                        | 数値           | claude のプロセス ID                                                                           | あり[^env-vars]                     | 両方               |
| `CLAUDE_SESSION_INGRESS_TOKEN_FILE`                 | パス           | セッションの取り込みに使うトークンを置いたファイル                                             | なし                                | スレッド           |
| `CLOUDSDK_AUTH_ACCESS_TOKEN`                        | 秘密の文字列   | gcloud のアクセストークン                                                                      | なし                                | 両方               |
| `CLOUDSDK_CORE_CUSTOM_CA_CERTS_FILE`                | パス           | gcloud が信頼する CA の束                                                                      | なし                                | 両方               |
| `CLOUDSDK_PROXY_ADDRESS`                            | 文字列         | gcloud が使うプロキシのアドレス                                                                | なし                                | 両方               |
| `CLOUDSDK_PROXY_PORT`                               | 数値           | gcloud が使うプロキシのポート                                                                  | なし                                | 両方               |
| `CLOUDSDK_PROXY_TYPE`                               | 文字列         | gcloud が使うプロキシの種類                                                                    | なし                                | 両方               |
| `COREPACK_ENABLE_AUTO_PIN`                          | 真偽値         | Corepack がパッケージマネージャーの版を package.json に書き込まない                            | なし                                | 両方               |
| `CURL_CA_BUNDLE`                                    | パス           | curl が信頼する CA の束                                                                        | なし                                | 両方               |
| `DEBIAN_FRONTEND`                                   | 文字列         | apt などが対話の質問をしない                                                                   | なし                                | 両方               |
| `DENO_CERT`                                         | パス           | Deno が信頼する CA の束                                                                        | なし                                | 両方               |
| `DENO_TLS_CA_STORE`                                 | 文字列         | Deno が使う証明書の置き場の種類                                                                | なし                                | 両方               |
| `DISABLE_AUTOUPDATER`                               | 真偽値         | バックグラウンドの更新の確認を止める                                                           | あり[^env-vars][^setup]             | 両方               |
| `DOCKER_HTTPS_PROXY`                                | URL            | Docker 向けに置かれた HTTPS のプロキシ                                                         | なし                                | 両方               |
| `DOCUMENTS_MCP_SCRATCH_ROOT`                        | パス           | 文書の MCP の作業用ディレクトリ                                                                | なし（本体に名前なし）              | 両方               |
| `ELECTRON_GET_USE_PROXY`                            | 真偽値         | Electron のダウンロードにプロキシを使う                                                        | なし                                | 両方               |
| `ENVRUNNER_SKIP_ACK`                                | 真偽値         | 環境ランナーの応答の確認を省く                                                                 | なし（本体に名前なし）              | 両方               |
| `ENV_MANAGER_ENABLE_DIAG_LOGS`                      | 真偽値         | 環境マネージャーの診断ログを出す                                                               | なし（本体に名前なし）              | 両方               |
| `FSSPEC_GCS`                                        | JSON           | Python の fsspec が Google Cloud Storage に渡す設定                                            | なし                                | 両方               |
| `GCM_INTERACTIVE`                                   | 文字列         | Git Credential Manager に対話の入力を求めさせない                                              | なし                                | 両方               |
| `GH_NO_UPDATE_NOTIFIER`                             | 真偽値         | GitHub CLI の更新の通知を出さない                                                              | なし                                | 両方               |
| `GH_TOKEN`                                          | 秘密の文字列   | GitHub CLI のトークン                                                                          | 言及のみ[^env-vars]                 | 両方               |
| `GITHUB_TOKEN`                                      | 秘密の文字列   | GitHub のトークン                                                                              | 言及のみ[^env-vars]                 | 両方               |
| `GIT_ASKPASS`                                       | 文字列         | Git がパスワードを尋ねるプログラム（このスレッドでは空）                                       | なし                                | 両方               |
| `GIT_CONFIG_COUNT`                                  | 数値           | 環境変数で渡す Git の設定の数                                                                  | 言及のみ[^env-vars]                 | 両方               |
| `GIT_CONFIG_KEY_0`                                  | 文字列         | 環境変数で渡す Git の設定のキー                                                                | 言及のみ[^env-vars]                 | 両方               |
| `GIT_CONFIG_KEY_1`                                  | 文字列         | 環境変数で渡す Git の設定のキー                                                                | 言及のみ[^env-vars]                 | 両方               |
| `GIT_CONFIG_KEY_2`                                  | 文字列         | 環境変数で渡す Git の設定のキー                                                                | 言及のみ[^env-vars]                 | 両方               |
| `GIT_CONFIG_VALUE_0`                                | 真偽値         | 環境変数で渡す Git の設定の値                                                                  | 言及のみ[^env-vars]                 | 両方               |
| `GIT_CONFIG_VALUE_1`                                | 文字列         | 環境変数で渡す Git の設定の値。SSH の形の GitHub の URL を書き換える                           | 言及のみ[^env-vars]                 | 両方               |
| `GIT_CONFIG_VALUE_2`                                | 文字列         | 環境変数で渡す Git の設定の値。SSH の形の GitHub の URL を書き換える                           | 言及のみ[^env-vars]                 | 両方               |
| `GIT_EDITOR`                                        | 文字列         | Git が開くエディター（何もしないコマンド）                                                     | なし                                | 両方               |
| `GIT_SSL_CAINFO`                                    | パス           | Git が信頼する CA の束                                                                         | なし                                | 両方               |
| `GIT_TERMINAL_PROMPT`                               | 真偽値         | Git が端末で資格情報を尋ねない                                                                 | なし                                | 両方               |
| `GLOBAL_AGENT_HTTPS_PROXY`                          | URL            | Node の global-agent が使う HTTPS のプロキシ                                                   | なし                                | 両方               |
| `GLOBAL_AGENT_NO_PROXY`                             | ホストの一覧   | global-agent がプロキシを通さないホスト                                                        | なし                                | 両方               |
| `GRPC_DEFAULT_SSL_ROOTS_FILE_PATH`                  | パス           | gRPC が信頼する CA の束                                                                        | なし                                | 両方               |
| `HEX_CACERTS_PATH`                                  | パス           | Elixir の Hex が信頼する CA の束                                                               | なし                                | 両方               |
| `HOME`                                              | パス           | ホームディレクトリ                                                                             | 言及のみ[^env-vars]                 | 両方               |
| `HTTPLIB2_CA_CERTS`                                 | パス           | Python の httplib2 が信頼する CA の束                                                          | なし                                | 両方               |
| `HTTPS_PROXY`                                       | URL            | HTTPS のプロキシ                                                                               | あり[^env-vars][^network]           | 両方               |
| `IS_SANDBOX`                                        | 真偽値         | サンドボックスの中で動いていることを示す                                                       | なし                                | 両方               |
| `JAVA_HOME`                                         | パス           | JDK の置き場所                                                                                 | なし                                | 両方               |
| `JAVA_TOOL_OPTIONS`                                 | 文字列         | JVM の起動オプション。信頼する証明書の置き場を指定する                                         | なし                                | 両方               |
| `LC_CTYPE`                                          | 文字列         | 文字の種類のロケール                                                                           | なし                                | スレッド           |
| `MATPLOTLIBRC`                                      | パス           | matplotlib の設定ファイルの置き場所                                                            | なし                                | 両方               |
| `MAX_MCP_OUTPUT_TOKENS`                             | 数値           | MCP ツールの出力のトークン数の上限                                                             | あり[^env-vars][^mcp]               | 両方               |
| `MAX_THINKING_TOKENS`                               | 数値           | 思考の予算を固定する                                                                           | あり[^env-vars]                     | 両方               |
| `MCP_CONNECTION_NONBLOCKING`                        | 真偽値         | MCP サーバーの接続を待たずに始める                                                             | あり[^env-vars]                     | 両方               |
| `MCP_TIMEOUT`                                       | 数値           | MCP サーバーの起動を待つ時間                                                                   | あり[^env-vars][^cli]               | 両方               |
| `MCP_TOOL_TIMEOUT`                                  | 数値           | MCP ツールの呼び出し全体の制限時間                                                             | あり[^env-vars][^mcp]               | 両方               |
| `NIX_PROFILES`                                      | パスの一覧     | Nix のプロファイル                                                                             | なし                                | 両方               |
| `NIX_SSL_CERT_FILE`                                 | パス           | Nix が信頼する CA の束                                                                         | なし                                | 両方               |
| `NODE_EXTRA_CA_CERTS`                               | パス           | Node に追加で信頼させる CA 証明書。クラウドのセッションは settings の `env` からの値を無視する | 言及のみ[^env-vars][^network][^web] | 両方               |
| `NODE_OPTIONS`                                      | 文字列         | Node の起動オプション。OpenSSL の CA を使わせ、ヒープの上限を上げる                            | なし                                | 両方               |
| `NODE_PATH`                                         | パス           | Node がモジュールを探す追加の場所                                                              | なし                                | 両方               |
| `NO_PROXY`                                          | ホストの一覧   | プロキシを通さないホスト                                                                       | あり[^env-vars][^network]           | 両方               |
| `NPM_CONFIG_USERCONFIG`                             | パス           | npm の利用者設定ファイル                                                                       | なし                                | 両方               |
| `NoDefaultCurrentDirectoryInExePath`                | 真偽値         | 実行ファイルの検索で現在のディレクトリを使わない（Windows 由来の名前）                         | なし                                | 両方               |
| `OLDPWD`                                            | パス           | 直前の作業ディレクトリ                                                                         | なし                                | 両方               |
| `ORT_DISABLE_TELEMETRY`                             | 真偽値         | ONNX Runtime のテレメトリを止める                                                              | なし                                | 両方               |
| `PATH`                                              | パスの一覧     | コマンドを探すディレクトリ                                                                     | 言及のみ[^env-vars]                 | 両方               |
| `PIP_CERT`                                          | パス           | pip が信頼する CA の束                                                                         | なし                                | 両方               |
| `PIP_CONFIG_FILE`                                   | パス           | pip の設定ファイル                                                                             | なし                                | 両方               |
| `PLAYWRIGHT_BROWSERS_PATH`                          | パス           | Playwright のブラウザーの置き場所                                                              | なし                                | 両方               |
| `PLAYWRIGHT_DOWNLOAD_HOST`                          | URL            | Playwright がブラウザーを取りに行く先                                                          | なし                                | 両方               |
| `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD`                  | 真偽値         | Playwright のブラウザーをダウンロードしない                                                    | なし                                | 両方               |
| `PWD`                                               | パス           | いまの作業ディレクトリ                                                                         | なし                                | 両方               |
| `PYTHONUNBUFFERED`                                  | 真偽値         | Python の出力をバッファーしない                                                                | なし                                | 両方               |
| `RBENV_ROOT`                                        | パス           | rbenv の置き場所                                                                               | なし                                | 両方               |
| `REQUESTS_CA_BUNDLE`                                | パス           | Python の requests が信頼する CA の束                                                          | なし                                | 両方               |
| `RUSTUP_HOME`                                       | パス           | rustup の置き場所                                                                              | なし                                | 両方               |
| `RUST_BACKTRACE`                                    | 真偽値         | Rust のパニックでバックトレースを出す                                                          | なし                                | 両方               |
| `SBX_TELEMETRY_SOCKET`                              | パス           | サンドボックスの計測の送り先のソケット                                                         | なし（本体に名前なし）              | 両方               |
| `SESSION_INGRESS_URL`                               | URL            | セッションの取り込み先の URL                                                                   | なし                                | 両方               |
| `SHELL`                                             | パス           | ログインシェル                                                                                 | 言及のみ[^env-vars]                 | 両方               |
| `SHLVL`                                             | 数値           | シェルの入れ子の深さ                                                                           | なし                                | 両方               |
| `SKIP_PLUGIN_MARKETPLACE`                           | 真偽値         | プラグインのマーケットプレイスの読み込みを省く                                                 | なし（本体に名前なし）              | 両方               |
| `SSL_CERT_FILE`                                     | パス           | OpenSSL を使う多くのツールが信頼する CA の束                                                   | なし                                | 両方               |
| `SYSTEM_REMINDER_MEMORY_CONTEXT`                    | 真偽値         | メモリの内容をシステムの注意書きとして渡す                                                     | なし                                | 両方               |
| `TEMP`                                              | パス           | 一時ファイルの置き場所                                                                         | 言及のみ[^env-vars]                 | 両方               |
| `TERM`                                              | 文字列         | 端末の種類                                                                                     | 言及のみ[^env-vars]                 | 両方               |
| `TMP`                                               | パス           | 一時ファイルの置き場所                                                                         | なし                                | 両方               |
| `TMPDIR`                                            | パス           | 一時ファイルの置き場所                                                                         | 言及のみ[^env-vars]                 | 両方               |
| `TRACEPARENT`                                       | ID             | Bash やフックのサブプロセスに渡す W3C のトレースの文脈                                         | 言及のみ[^env-vars]                 | 両方               |
| `USE_BUILTIN_RIPGREP`                               | 真偽値         | 同梱の ripgrep を使うか、システムのものを使うか                                                | あり[^env-vars][^troubleshooting]   | 両方               |
| `USE_SHTTP_MCP`                                     | 真偽値         | MCP に Streamable HTTP を使う                                                                  | なし（本体に名前なし）              | 両方               |
| `UV_NATIVE_TLS`                                     | 真偽値         | uv に OS の証明書の置き場を使わせる                                                            | なし                                | 両方               |
| `XDG_DATA_DIRS`                                     | パスの一覧     | データファイルを探すディレクトリ                                                               | なし                                | 両方               |
| `YARN_HTTPS_PROXY`                                  | URL            | Yarn が使う HTTPS のプロキシ                                                                   | なし                                | 両方               |
| `YARN_NETWORK_CONCURRENCY`                          | 数値           | Yarn の同時通信数                                                                              | なし                                | 両方               |
| `_`                                                 | パス           | 直前に実行したコマンド                                                                         | なし                                | 両方               |
| `__ETC_PROFILE_NIX_SOURCED`                         | 真偽値         | Nix のシェル設定を読み込み済みという印                                                         | なし                                | 両方               |
| `https_proxy`                                       | URL            | `HTTPS_PROXY` の小文字の綴り。こちらが先に読まれる                                             | 言及のみ[^env-vars][^network]       | 両方               |
| `no_proxy`                                          | ホストの一覧   | `NO_PROXY` の小文字の綴り                                                                      | 言及のみ[^network]                  | 両方               |
| `npm_config_https_proxy`                            | URL            | npm が使う HTTPS のプロキシ                                                                    | なし                                | 両方               |
| `npm_config_noproxy`                                | ホストの一覧   | npm がプロキシを通さないホスト                                                                 | なし                                | 両方               |

## オーケストレーターとスレッドの違い

オーケストレーターだけにある 6 個は、会話を受け持つセッションの振る舞いを決める変数である。git の指示を外すもの、安全分類器によるモデルの切り替えを止めるもの、保存されたフォルダーの信頼を無視するものがある。うち `CLAUDE_CODE_DISABLE_GIT_INSTRUCTIONS` と `CLAUDE_CODE_DISABLE_REFUSAL_FALLBACK` は公式に記載がある。この 6 個の値の形は確かめていない。

スレッドだけにある 32 個には、Artifact の機能の切り替え、セッションの起動の時刻とワーカーの世代、WebFetch と WebSearch をクラウドの側のプロキシから送る指定、利用者のメールアドレスが含まれる。スレッドは作業を受け持つセッションとして、より多くの道具を持たされている。

[^env-vars]: 「[Environment variables](https://code.claude.com/docs/en/env-vars)」Claude Code Docs。2026年12月1日に閲覧。表は最後の行まで読んだ。

[^network]: 「[Enterprise network configuration](https://code.claude.com/docs/en/network-config)」Claude Code Docs。2026年12月1日に閲覧。

[^setup]: 「[Set up Claude Code](https://code.claude.com/docs/en/setup)」Claude Code Docs。2026年12月1日に閲覧。

[^troubleshooting]: 「[Troubleshooting](https://code.claude.com/docs/en/troubleshooting)」Claude Code Docs。2026年12月1日に閲覧。

[^mcp]: 「[Connect Claude Code to tools via MCP](https://code.claude.com/docs/en/mcp)」Claude Code Docs。2026年12月1日に閲覧。

[^cli]: 「[CLI reference](https://code.claude.com/docs/en/cli-reference)」Claude Code Docs。2026年12月1日に閲覧。

[^web]: 「[Claude Code on the web](https://code.claude.com/docs/en/claude-code-on-the-web)」Claude Code Docs。2026年12月1日に閲覧。
