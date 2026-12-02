# utsushimi

パーツ分けした立ち絵を、ブラウザの WebGL2 でマウスやカメラやマイクに合わせて動かすエンジンである。[rotejin/Keshin2D](https://github.com/rotejin/Keshin2D) のコミット [`028bd9a`](https://github.com/rotejin/Keshin2D/tree/028bd9a61c1f65f2b73f2a41460ba01eb9221dee) のエンジンを TypeScript と Effect へ移植したものである。

[masseater.dev/utsushimi](https://masseater.dev/utsushimi/) で動かせる。

## URL パラメータ

| パラメータ | 値                                                                     |
| ---------- | ---------------------------------------------------------------------- |
| `model`    | `kurage02`（既定）か `chiwa`                                           |
| `mode`     | `mouse`（既定）、`demo`、`camera`                                      |
| `exp`      | 表情の名前（`にこ`、`怒り` など）                                      |
| `mic`      | `1` でマイクの声に口を合わせる。最初のクリックかキー入力のあとに始まる |
| `hair`     | `0` で髪を描かない                                                     |
| `dir`      | `0` から `8` で向きを固定する                                          |
| `sim`      | 秒数を渡すと、その時点まで進めて止める                                 |

## ライセンス

- Keshin2D のエンジンと、同梱モデル `kurage02` と `chiwa` は MIT License である。著作権者はろてじんで、年は 2026 年である。全文は [LICENSES/Keshin2D-MIT.txt](LICENSES/Keshin2D-MIT.txt) に書いてある。
- まばたきのあとの瞳の動きは [PuruPuru PNGTuber](https://github.com/rotejin/PuruPuruPNGTuber) の式と定数に基づく。Apache License 2.0 である（Copyright 2026 masa）。全文は [LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt) に書いてある。
- カメラの顔の追跡に使う MediaPipe Tasks Vision と Face Landmarker のモデルは、Google の Apache License 2.0 である。
- このプロジェクトは Live2D Inc. と関係がない。
