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

Node.js 26 は、JavaScript ランタイムである Node.js のリリースラインである。最新バージョンは26.15.0で、2026年12月7日にリリースされた[^dist]。

組み込みモジュール、ブラウザ互換のグローバルAPI、およびTypeScriptを実行するモジュールシステムを備えている。また、テストランナー、権限モデル、単一実行可能なアプリケーション、診断ツール[^api]も備えている。

本記事は、APIドキュメント 26.15.0 および v26.15.0 タグ[^api][^quic] のソースに準拠している。安定した機能と実験的な機能を区別して記載していない。

## 組み込みモジュール

### 基礎とユーティリティ

- `node:assert` は、`deepStrictEqual` や `partialDeepStrictEqual` などのアサーション関数を提供する。
- `node:buffer` はバイト列を処理し、そのエンコーディングを変換する。
  - バイトが有効なUTF-8、ASCII、またはLatin-1であるかを確認する。
  - `Blob` と `File` は不変のバイナリデータを表す。
- `node:events` は、`EventEmitter` と DOM 互換の `EventTarget` を提供する。
  - `events.once()` および `events.on()` は、イベントをプロミスまたは非同期イテレータとして待機する。
- `node:util` はこれらの関数を提供する。
  - `inspect()` と `format()` は、値をテキストに変換する。
  - `styleText()` はテキストを色付けする。
  - `parseArgs()` はコマンドライン引数を解析する。
  - `parseEnv()` は `.env` テキストを解析する。
  - `debounce()` と `throttle()` は、関数の実行頻度を制限する。
  - `diff()` は Myers アルゴリズムを用いて2つの値を比較する。
  - `getCallSites()` は呼び出し元のスタックを返す。
- `node:path` はパスを結合し、正規化する。
  - `path.matchesGlob()` は、パスがグロブパターンに一致するかを判定する。
- `node:url` は WHATWG の `URL` および `URLPattern` を提供する。
  - `file:` のURLとパスを変換する。
- `node:timers/promises` は、Promise を返すタイマーを提供する。
  - `scheduler.wait()` および `scheduler.yield()` は、待機し、制御を譲る。
- これらのモジュールは、その他の基本的なツールを提供する。
  - `node:console` は、任意のストリームに書き込む。
  - `node:os` はオペレーティングシステムに関する情報を読み取る。
  - `node:tty` はターミナルを制御する。
  - `node:readline` は入力を1行ずつ読み込む。
  - `node:repl` は REPL を組み込む。

### ファイルシステム

- `node:fs` は POSIX 準拠のファイル操作を提供する。
  - 各操作には、コールバック、同期、およびPromise形式がある。
  - `FileHandle`はオープンファイルを表す。
- `fs.glob()` はグロブパターンでファイルを一覧表示する。
- `fs.cp()` はディレクトリを再帰的にコピーする。
- `fs.watch()` はファイルやディレクトリを監視する。
- `fs.openAsBlob()` は、ファイルを `Blob` として開く。
- `fsPromises.mkdtempDisposable()` は、破棄時に削除される一時ディレクトリを作成する。
- `fs.mkstemp()` は、一意の名前を持つ一時ファイルを作成して開く。
- `fs.Utf8Stream` は、任意の時点でフラッシュできる高速な UTF-8 ライターである。

### ストリーム

- `node:stream` は、イベント駆動型の `Readable` および `Writable` を提供する。
  - `pipeline()` はストリームを接続する。
  - `Readable` には、`map` や `filter` などのイテレータヘルパーがある。
- `fromWeb()` と `toWeb()` は、Node.js ストリームと Web ストリームを相互に変換する。
- `node:stream/consumers` は、ストリーム全体をテキストまたはJSONとして読み込む。
- `node:stream/iter` は、イテラブルを基盤としたストリームAPIである。
  - プルパイプラインとプッシュライターを備えている。
  - `broadcast()` と `share()` により、複数の利用者が単一のソースを読み取ることができる。
  - 従来のストリームと相互に変換する。
- `node:zlib/iter` は、`node:stream/iter` の圧縮変換を提供する。

### ネットワーク

- `node:net` は TCP および IPC サーバーとクライアントを提供する。
  - `BlockList` には拒否されたアドレスが格納されている。
  - Happy EyeballsはIPv4とIPv6を並行して試す。
- `node:dgram` は UDP ソケットを提供する。
- `node:dns` は名前を解決する。
- `node:http` および `node:https` は、HTTP/1.1 サーバーおよびクライアントを提供する。
  - Early Hintsなどの1xxレスポンスを送信する。
  - 組み込みプロキシは、`HTTP_PROXY` および `NO_PROXY` に従う。
  - `WebSocket` は WebSocket クライアントである。
- `node:http2` は HTTP/2 セッションとストリームを提供する。
  - その互換性APIは `node:http` と同じ形式である。
- `node:tls` は、SNI および ALPN を備えた TLS を提供する。
  - デフォルトのCA証明書を置き換えることができる。
- `node:dtls` は UDP 経由で DTLS を提供する。
- `node:quic` は QUIC[^quic] を提供する。
  - `quic.listen()` はサーバーを起動する。
  - `quic.connect()` はサーバーに接続する。
  - `QuicEndpoint`は、接続制限およびレート制限を持つUDPソケットを表す。
  - `QuicSession`は、ストリーム、データグラム、および0-RTTを処理する。
  - `QuicStream` は HTTP/3 のヘッダーとトレーラーを送信する。
  - TLSキーログとqlogを記録する。
  - 統計情報を保持し、診断チャネルを公開する。

### 暗号

- `node:crypto` はハッシュとHMACを提供する。
  - `crypto.hash()` は、1回の呼び出しでハッシュ値を計算する。
  - `createMac()` は OpenSSL プロバイダーの MAC アルゴリズムを使用する。
- GCMやGCM-SIVなどの暗号を用いて暗号化・復号する。
- データに署名し、検証する。
- ECDHで鍵を交換し、KEMで鍵をカプセル化する。
- `KeyObject` は PEM、DER、および JWK のキーを読み書きする。
- scrypt、HKDF、Argon2を用いて鍵を導出する。
- ランダムなバイトとUUIDv7を生成する。
- `X509Certificate` は証明書を解析する。
- `timingSafeEqual()` は定数時間で値を比較する。

### プロセスと並行処理

- `node:child_process` は子プロセスを起動する。
- `node:cluster` は、ワーカープロセス間でサーバーポートを共有する。
- `node:worker_threads` は、JavaScript を並列スレッドで実行する。
  - `postMessageToThread()` は、IDを指定してスレッドにメッセージを送信する。
  - `worker_threads.locks` は、スレッド間で共有される名前付きロックを提供する。
- `AsyncLocalStorage` は、非同期フローに沿って値を転送する。
  - `withScope()` は、`using` ブロックが終了した際に直前の値を復元する。

### データベースと圧縮

- `node:sqlite` は組み込みの SQLite データベースを開く。
  - 準備済みのステートメントがある。
  - `SQLTagStore` は、タグ付きテンプレートとして記述されたSQLを実行する。
  - ユーザー定義関数や仮想テーブルを登録する。
  - 変更をセッションとして記録し、変更セットを適用する。
  - データベースをシリアライズし、バックアップする。
- `node:zlib` は gzip、Brotli、Zstandard で圧縮する。
  - CRC-32を計算する。
  - ZIPアーカイブを読み書きする。

### ランタイムおよび低レベルAPI

- `node:vm` は、別の V8 コンテキストでコードを実行する。
- `node:v8` は値をシリアライズし、ヒープスナップショットを取得する。
  - プロセス内でCPUおよびヒーププロファイルを開始する。
  - ガベージコレクションを記録する。
- `node:wasi` は WASI を使用して WebAssembly を実行する。
- `node:ffi` は共有ライブラリを読み込み、ネイティブ関数を呼び出す。
- `node:vfs` は仮想ファイルシステムをマウントする。
  - そのAPIは`node:fs`と同じ形式である。
  - メモリまたはZIPファイルを元にできる。
- `node:bench` はベンチマークを定義し、実行する。
- `Intl` は ICU を使い、ロケールに応じて文字列をフォーマットし、比較する。

## グローバルオブジェクト

- Node.jsには、`process`や`Buffer`といった独自のグローバルがある。
- `process` は、実行中のプロセスに関する情報を提供する。
  - `loadEnvFile()` は `.env` ファイルをロードする。
  - `execve()` はプロセスを置き換える。
  - `finalization` は終了時にクリーンアップを実行する。
  - `getBuiltinModule()` は、組み込みモジュールを同期的に取得する。
- 次のブラウザ互換のグローバルが利用できる。
  - `fetch` と `WebSocket` はネットワーク経由で通信する。
  - `EventSource` はサーバーから送信されるイベントを受け取る。
  - `AbortController` は操作をキャンセルする。
  - `URLPattern` は URL にマッチする。
  - Web Streams と `CompressionStream` はストリームを処理する。
  - `structuredClone()` は値をコピーする。
  - `localStorage` と `sessionStorage` はデータを格納する。
  - Web Workerはコードを並列に実行する。
  - `ShadowRealm` は独立したグローバル環境を作成する。
- Web Cryptoは、Ed25519、ML-DSA、ML-KEMなどのアルゴリズムをサポートしている。

## モジュールシステム

- ESモジュールには、`import.meta.dirname`、`import.meta.filename`、および`import.meta.main`がある。
- ESモジュールは、JSON、テキスト、WebAssemblyをインポートできる。
- CommonJSは`require(esm)`で同期的なESモジュールグラフを読み込むことができる。
- Node.jsは構文からファイルの形式を検出する。
- Node.jsは`package.json`内の`exports`、`imports`、`type`を読み込む。
- パッケージマップは、JSONファイルからパッケージがどこで解決されるかを決定する。
- `node:module` は、同期的な解決およびロードフック用の `registerHooks()` を提供する。
  - また、コンパイルキャッシュとソースマップのAPIも提供している。
- 消去可能な構文だけの TypeScript ファイルは、型がスペースに置き換えられて実行される。

## コマンドラインと設定

- コマンドラインはファイルやインラインコードを実行する。
  - `--import` はモジュールをプリロードする。
  - `--conditions` はエクスポート条件を追加する。
- `node.config.json` には Node.js のオプションが格納されている。
  - また、テストランナーと権限モデルのオプションも保持している。
- `--env-file` は `.env` ファイルを読み込む。
- `--watch` は、ファイルが変更された際にプロセスを再起動する。
- `node --run` は `package.json` 内のスクリプトを実行する。
- `NODE_COMPILE_CACHE` はコンパイルキャッシュを有効にする。
- `NODE_USE_ENV_PROXY` は組み込みプロキシを有効にする。

## テストランナー

- `node:test` は、`test()` および `describe()` を用いてテストとスイートを定義する。
- `node --test` はテストファイルを検索して実行する。
  - 名前またはタグでテストをフィルタリングする。
  - テストを分割し、その順序をランダムにする。
  - 失敗したテストのみを再実行する。
- カバレッジを収集する。
- 関数、モジュール、タイマーをモックする。
- スナップショットテストを行う。
- TAPやJUnitなどのレポーターが結果を書き出す。
- テストランナーは、テストイベントを診断チャネルにパブリッシュする。

## 開発ツール

- REPLにはトップレベルの`await`と永続的な履歴がある。
- `node inspect` はコマンドラインデバッガである。
  - そのプローブモードでは、操作なしに式を評価する。
- インスペクターはChrome DevToolsに接続する。
  - ネットワークリクエストとワーカースレッドを表示する。
- `node --bench` はベンチマークを実行する。

## 単一実行ファイルアプリケーション

- 単一の実行可能アプリケーションは、Node.jsのバイナリにスクリプトを埋め込む。
- アセットを同梱する。
  - それらを読み取り専用の仮想ファイルシステムとして公開できる。
- スタートアップスナップショットから開始できる。
- V8コードキャッシュを含めることができる。
- `node:sea` は実行時にバンドルされたアセットを読み込む。

## 権限モデル

- 権限モデルでは、デフォルトでファイル、子プロセス、およびネットワークへのアクセスが拒否される。
  - ネイティブアドオン、FFI、WASIも拒否する。
- `--allow-*` フラグと `node.config.json` でアクセスを許可する。
- `process.permission.has()` は権限を照会する。
- `process.permission.drop()` は、権限を以後手放す。

## 診断

- `node:diagnostics_channel` は、名前付きチャネルをパブリッシュおよびサブスクライブする。
  - `TracingChannel` は、操作の開始から終了までを追跡する。
  - チャネルは値を `AsyncLocalStorage` にバインドできる。
- Node.jsは組み込みチャネルを公開している。
  - HTTPとモジュール読み込みにはチャネルがある。
  - 子プロセスとSQLiteにはチャネルがある。
  - テストランナーにはチャネルがある。
- 診断レポートは、スタックとリソースをJSONファイルに書き出す。
- CPUプロファイルやヒープスナップショットは、フラグやコードから取得できる。
- `node:perf_hooks` はマークとメジャーを提供する。
  - `monitorEventLoopDelay()` は、イベントループの遅延を計測する。

## CおよびC++ API

- Node-APIは、Node.jsのバージョンを問わず動作するネイティブアドオンをビルドする。
- C++アドオンはNode.jsの内部APIを利用できる。
- Node.js を組み込む側は、他のプログラム内でNode.jsを実行できる。

[^dist]: Node.js「[Node.js release index](https://nodejs.org/dist/index.json)」。2026年12月13日に閲覧。

[^api]: Node.js「[Node.js v26.15.0 documentation](https://nodejs.org/docs/v26.15.0/api/all.json)」。2026年12月13日に閲覧。

[^quic]: Node.js「[doc/api/quic.md at v26.15.0](https://github.com/nodejs/node/blob/v26.15.0/doc/api/quic.md)」GitHub。2026年12月13日に閲覧。
