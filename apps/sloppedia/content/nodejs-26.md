---
title: "Node.js 26"
description: "JavaScript ランタイムの Node.js のリリースライン。最新は2026年12月7日の 26.15.0 で、組み込みモジュール、TypeScript の型除去、テストランナー、権限モデル、単一実行ファイル、診断ツールを持つ。"
tags: ["ランタイム", "JavaScript", "TypeScript", "Node.js", "2026年のソフトウェア"]
published: true
infobox:
  - label: "開発"
    value: "OpenJS Foundation の Node.js プロジェクト"
  - label: "最新のリリース"
    value: "26.15.0（2026年12月7日）"
  - label: "言語"
    value: "C++、JavaScript"
  - label: "エンジン"
    value: "V8"
  - label: "URL"
    value: "nodejs.org"
    href: "https://nodejs.org/"
---

Node.js 26 は、JavaScript ランタイムの Node.jsのリリースラインであり、最新バージョンは2026年12月7日にリリースされた26.15.0である[^dist]。本バージョンには、ファイル、ネットワーク、暗号、プロセス、データベース、圧縮用の組み込みモジュール、ブラウザ互換のグローバルAPI、型を剥ぎ取ってTypeScriptを実行するモジュールシステム、テストランナー、権限モデル、単一実行可能なアプリケーション、および診断ツール[^api]が含まれている。

本記事のリストは、APIドキュメント 26.15.0 および v26.15.0 タグ[^api][^quic] のソースに準拠している。安定した機能と実験的な機能を区別してはいない。

## 組み込みモジュール

### 基礎とユーティリティ

- `node:assert` は `strictEqual`、`deepStrictEqual`、`partialDeepStrictEqual`、`throws`、`match` などのアサーション関数を提供し、`Assert` クラスは独自の設定を持つアサーションインスタンスを作成する。
- `node:buffer` は固定長のバイトシーケンスを処理し、バイトが有効な UTF-8、ASCII、または Latin-1 であるかを確認し、エンコーディングを変換する。`Blob` と `File` は不変のバイナリデータを表す。
- `node:events` は、イベントをプロミスまたは非同期イテレータとして待機する `EventEmitter`、`events.once()`、`events.on()`、およびDOM互換の `EventTarget` を提供する。
- `node:util` は `inspect()` や `format()` で値をフォーマットし、`styleText()` でテキストを色付けし、`parseArgs()` でコマンドライン引数を解析し、`parseEnv()` で `.env` テキストを解析する。また、`debounce()`、`throttle()`、Myers アルゴリズムによる `diff()`、呼び出し元のスタックに対する `getCallSites()`、`MIMEType`、および `util.types` での型チェックを提供する。
- `node:path` はパスの結合、正規化、分割を行い、`path.matchesGlob()` はパスをグロブパターンに照合する。
- `node:url` は WHATWG の `URL`、`URLSearchParams`、`URLPattern` を提供し、`file:` の URL とパスを相互に変換する。
- `node:timers` および `node:timers/promises` は、Promise を返すタイマー、`setInterval` の非同期イテレータ版、ならびに `scheduler.wait()` および `scheduler.yield()` を提供する。
- `node:console`、`node:os`、`node:tty`、`node:readline`、`node:repl`、`node:querystring`、および `node:string_decoder` は、コンソール、OS情報、ターミナル制御、行入力、組み込み可能なREPL、クエリ文字列、およびマルチバイトデコーディングを提供する。

### ファイルシステム

- `node:fs` は、コールバック、同期、および Promise 形式による POSIX 準拠のファイル操作を提供し、オープンファイルの場合は `FileHandle` を使用する。
- `fs.glob()` はグロブパターンでファイルを一覧表示し、`fs.cp()` はディレクトリを再帰的にコピーし、`fs.watch()` はファイルやディレクトリを監視する。
- `fs.openAsBlob()` はファイルを `Blob` として開き、`fs.statfs()` はファイルシステムの容量を読み取る。
- `fsPromises.mkdtempDisposable()` は破棄時に削除される一時ディレクトリを作成し、`fs.mkstemp()` は一意の名前を持つ一時ファイルを作成して開く。
- `filehandle.pull()` および `filehandle.writer()` は `node:stream/iter` 形式でファイルを読み書きし、`fs.Utf8Stream` はオンデマンドでフラッシュ可能な高速な UTF-8 ライターである。

### ストリーム

- `node:stream` は、イベント駆動型の `Readable`、`Writable`、`Duplex`、`Transform` と、`pipeline()`、`finished()`、`compose()`、`duplexPair()` を提供する。
- `Readable` には、`map`、`filter`、`reduce`、`toArray`、`take`、`flatMap` といったイテレータヘルパーがある。
- `fromWeb()` と `toWeb()` は Node.js ストリームと Web ストリームを変換し、`node:stream/consumers` はストリーム全体をテキスト、JSON、バイト、または blob として読み込む。
- `node:stream/iter` は、イテラブルを基盤としたストリームAPIである。プルパイプライン、プッシュライター、デュプレックスチャネル、複数のコンシューマー向けの `broadcast()` および `share()`、`merge()`、バックプレッシャーポリシー、ならびに従来のストリームとの相互変換機能を備えている。
- `node:zlib/iter` は、`node:stream/iter` に対して gzip、deflate、Brotli、および Zstandard 変換を提供する。

### ネットワーク

- `node:net` は TCP および IPC のサーバーとクライアント、拒否するアドレスの `BlockList`、`SocketAddress`、IPv4 と IPv6 を並列に試す Happy Eyeballs を提供する。
- `node:dgram` は UDP ソケットを提供し、`node:dns` は `getaddrinfo` または DNS サーバーへの直接クエリを通じて名前を解決する。
- `node:http` および `node:https` は、HTTP/1.1 サーバーとクライアント、Early Hints などの 1xx レスポンス、`HTTP_PROXY`、`HTTPS_PROXY`、`NO_PROXY` に従う組み込みプロキシ、および `WebSocket` クライアントを提供する。
- `node:http2` は、HTTP/2 セッションおよびストリーム、サーバープッシュ、拡張 CONNECT、ALTSVC、ORIGIN を提供し、`node:http` をモデルとした互換 API を備えている。
- `node:tls` は、SNI、ALPN、PSK、およびセッション再開機能を備えたTLSを提供し、デフォルトのCA証明書を読み取って置き換えることができる。
- `node:dtls` は UDP 経由で DTLS を提供する。
- `node:quic` は QUIC[^quic] を提供する。`quic.listen()` および `quic.connect()` はサーバーとクライアントを起動し、`QuicEndpoint` は接続制限、SNI 設定、ブロックリスト、レート制限を含む UDP ソケットを表し、`QuicSession` は双方向および単方向ストリーム、データグラム、0-RTT、セッション再開を処理し、`QuicStream` は HTTP/3 ヘッダー、情報ヘッダー、およびトレーラーを送信する。また、TLS キーログと qlog を書き込み、エンドポイント、セッション、ストリームの統計情報を保持し、診断チャネルを公開する。

### 暗号

- `node:crypto` は、ハッシュとHMAC、ワンショットの `crypto.hash()`、KMAC などの OpenSSL プロバイダーが提供する MAC アルゴリズム、および GCM、CCM、XTS、SIV、GCM-SIV を含む暗号を提供する。
- 署名と検証を行い、公開鍵で暗号化し、Diffie-HellmanおよびECDHで鍵を交換し、KEMで鍵をカプセル化する。
- `KeyObject` は PEM、DER、JWK、および生形式のキーを読み書きし、OpenSSL STORE からキーを読み込むこともできる。
- PBKDF2、scrypt、HKDF、Argon2を用いてキーを導出し、ランダムなバイト、整数、UUID、およびUUIDv7を生成する。
- `X509Certificate` は証明書を解析し、`parsePKCS12()` は PKCS#12 ファイルを読み込み、`timingSafeEqual()` は定数時間で値を比較する。

### プロセスと並行処理

- `node:child_process` は `spawn`、`exec`、`execFile`、`fork` で子プロセスを起動し、`node:cluster` はワーカープロセス間でサーバーポートを共有する。
- `node:worker_threads` は、リソース制限、メッセージチャネル、IDによるスレッドへの `postMessageToThread()`、および新しいワーカーに渡される環境データを用いて、JavaScript を並列スレッドで実行する。
- Web Lockは、スレッド間で共有される名前付きロックとして、`worker_threads.locks` および `navigator.locks` で提供されている。
- `AsyncLocalStorage` は非同期フローに沿って値を保持し、`withScope()` は `using` ブロックが終了した際に直前の値を復元する。

### データベースと圧縮

- `node:sqlite` は、組み込みの SQLite データベースを開く。これにはプリペアドステートメント、LRU キャッシュ付きのタグ付きテンプレート用の `SQLTagStore`、ユーザー定義関数および集計関数、仮想テーブル、セッションおよび変更セット、オーソリザー、拡張機能の読み込み、シリアライゼーション、およびバックアップが含まれる。
- `node:zlib` は、gzip、deflate、Brotli、Zstandard で圧縮を行い、CRC-32 および CRC-32C を計算し、ZIP アーカイブをメモリ上またはディスク上に読み書きする。

### ランタイムおよび低レベルAPI

- `node:vm` は、ES モジュールを含む別の V8 コンテキストでコードをコンパイルして実行する。
- `node:v8` は、値をシリアライズし、ヒープ統計情報とスナップショットを取得し、プロセス内で CPU およびヒーププロファイルを開始し、ガベージコレクションを記録し、コンストラクタでオブジェクトをカウントし、Promise を追跡する。
- `node:wasi` は WASI で WebAssembly を実行し、`node:ffi` は共有ライブラリを読み込み、JavaScript からネイティブ関数を呼び出す。
- `node:vfs` は、メモリ、実際のディレクトリ、またはZIPファイルをバックエンドとする、`node:fs` 形式のAPIを備えた仮想ファイルシステムをマウントする。
- `node:bench` はベンチマークを定義し、プロセス内で実行する。
- `Intl` の国際化 API は、ICU を使ってロケールに応じて文字列を比較・フォーマットする。

## グローバルオブジェクト

- Node.jsには、`process`、`Buffer`、`setImmediate`、`console`といった独自のグローバルがある。
- `process` は、引数、環境変数、`.env` ファイル用の `loadEnvFile()`、プロセスを置き換える `execve()`、終了時のクリーンアップ用の `finalization`、CPU・メモリ・リソース使用量、`getBuiltinModule()`、警告、権限状態、および診断レポートを提供する。
- ブラウザ互換のグローバル変数には、`fetch`、`WebSocket`、`EventSource`、`AbortController`、`URLPattern`、Web Streams、`CompressionStream` がある。ほかに `structuredClone()`、`performance`、`navigator`、`localStorage`、`sessionStorage`、Web Workers、`WebAssembly`、`ShadowRealm` もある。
- Web Cryptoは、AES、ChaCha20-Poly1305、Ed25519、Ed448、ML-DSA、ML-KEM、X25519、Argon2、SHA-3、`getPublicKey()`、および`SubtleCrypto.supports()`をサポートしている。

## モジュールシステム

- ESモジュールは、`import.meta.dirname`、`import.meta.filename`、`import.meta.main`、`import.meta.resolve()` を持つ。インポート属性、JSONモジュール、テキストモジュール、ソースフェーズのインポートを伴うWebAssemblyモジュール、およびネイティブアドオンもサポートしている。
- CommonJS は `require(esm)` で同期的な ES モジュールグラフを読み込むことができ、拡張子や `type` によって形式が定まっていないファイルも構文から検出される。
- `package.json` において、Node.js は `name`、`main`、`type`、`exports`、`imports`、`private`、`scripts`、および `module-sync` などの条件付きエクスポートを読み込む。
- パッケージマップでは、`node_modules` レイアウトではなく、JSON ファイルからパッケージが解決される場所を指定する。
- `node:module` は、同期的なリゾルブおよびロードフック用の `registerHooks()`、コンパイルキャッシュ、ソースマップAPI、および `stripTypeScriptTypes()` を提供する。
- 消去可能な構文のみで構成された TypeScript ファイルは、型をスペースに置き換えて実行される。`node_modules` 内での型削除は、フラグで許可されていない限り拒否される。

## コマンドラインと設定

- コマンドラインは、ファイル、標準入力、インラインコードを実行し、構文をチェックし、`--require` および `--import` でモジュールをプリロードし、`--conditions` でエクスポート条件を追加する。
- `node.config.json` には Node.js、テストランナー、ウォッチモード、および権限モデルのオプションが格納されており、メジャーバージョンに応じて設定を切り替えることができる。
- `--env-file` は `.env` ファイルを読み込み、`--watch` はファイルが変更された際にプロセスを再起動し、`node --run` は `package.json` 内のスクリプトを実行する。
- 環境変数には、`NODE_OPTIONS`、`NODE_COMPILE_CACHE`、`NODE_EXTRA_CA_CERTS`、`NODE_USE_SYSTEM_CA`、`NODE_USE_ENV_PROXY`、`NODE_V8_COVERAGE`、`FORCE_COLOR`、および`NO_COLOR`がある。

## テストランナー

- `node:test` は、`test()`、`describe()`、およびフックを用いてテストとスイートを定義し、サブテスト、スキップ、todo、only、および期待される失敗をサポートする。
- `node --test` は、テストファイルの検出と実行、名前やタグによるフィルタリング、シャード化、順序のランダム化、失敗したテストのみの再実行、およびグローバルセットアップの実行を行う。
- カバレッジ、関数およびメソッドのモック、モジュールモック、モックタイマーと日付、スナップショットテスト、カスタムアサーション、および spec、TAP、JUnit、lcov などのレポーターを備えている。
- テストランナーは、OpenTelemetryによるトレース用にテストイベントを診断チャネルにパブリッシュする。

## 開発ツール

- REPLには、トップレベルの`await`、逆引き検索、および永続的な履歴機能が備わっている。
- `node inspect` はコマンドラインデバッガであり、そのプローブモードでは、操作を行うことなく指定された箇所の式を評価する。
- インスペクターはChrome DevToolsに接続し、ネットワークリクエスト、Webストレージ、およびワーカースレッドを表示できる。
- `node --bench` はベンチマークを実行する。

## 単一実行ファイルアプリケーション

- 単一の実行可能アプリケーションは、JSON設定からNode.jsバイナリにスクリプトを埋め込む。
- アセットをバンドルし、読み取り専用の仮想ファイルシステムとして公開し、スタートアップスナップショットから起動し、V8コードキャッシュを含め、実行時に利用するNode.jsオプションを固定することができる。
- `node:sea` は実行時にバンドルされたアセットを読み込む。

## 権限モデル

- 権限モデルは、ファイルシステム、子プロセス、ワーカー、ネットワーク、ネイティブアドオン、FFI、WASI、インスペクター、および仮想ファイルシステムへのアクセスを拒否する。`--allow-*` フラグまたは `node.config.json` で許可したものだけが使える。
- `process.permission.has()` は権限を照会し、`process.permission.drop()` は以後のプロセスでその権限を手放す。

## 診断

- `node:diagnostics_channel` は名前付きチャネルをパブリッシュおよびサブスクライブする。`TracingChannel` は start、end、asyncStart、asyncEnd、および error イベントを用いて操作をトレースし、チャネルは `AsyncLocalStorage` に値をバインドできる。
- Node.jsは、コンソール、暗号、HTTP、HTTP/2、モジュール読み込み、net、UDP、子プロセス、ワーカー、Web Locks、SQLite、およびテストランナー用の組み込みチャネルを提供している。
- 診断レポートは、JavaScriptやネイティブスタック、ヒープ、リソース、および環境をJSONファイルに書き出す。
- CPUプロファイル、ヒーププロファイル、ヒープスナップショット、およびトレースイベントは、フラグまたはコードから取得できる。
- `node:perf_hooks` は、マークとメジャー、`eventLoopUtilization()`、`monitorEventLoopDelay()`、`PerformanceObserver`、および起動タイミングを提供する。

## CおよびC++ API

- Node-APIは、Node.jsのバージョンを問わず動作するネイティブアドオンをビルドする。
- C++アドオンや組み込みAPIにより、プログラムでアドオンをビルドしたり、Node.jsを組み込んだりできる。

[^dist]: Node.js「[Node.js release index](https://nodejs.org/dist/index.json)」。2026年12月13日閲覧。

[^api]: Node.js「[Node.js v26.15.0 documentation](https://nodejs.org/docs/v26.15.0/api/all.json)」。2026年12月13日閲覧。

[^quic]: Node.js「[doc/api/quic.md at v26.15.0](https://github.com/nodejs/node/blob/v26.15.0/doc/api/quic.md)」GitHub。2026年12月13日閲覧。
