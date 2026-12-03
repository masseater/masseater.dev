---
title: "ESLint 近代化計画"
description: "ESLint のメンテナー Nicholas C. Zakas が2026年12月に公開した、TypeScript
  対応、非同期化、プロジェクト単位の解析などコアを作り直す10項目の計画。"
tags:
  - "静的解析"
  - "JavaScript"
  - "TypeScript"
  - "2026年のソフトウェア"
published: true
infobox:
  - label: "提案者"
    value: "Nicholas C. Zakas"
  - label: "公開日"
    value: "2026年12月2日"
  - label: "対象"
    value: "ESLint"
  - label: "URL"
    value: "eslint/eslint#21623"
    href: "https://github.com/eslint/eslint/discussions/21623"
---

ESLint 近代化計画は、メンテナーの Nicholas C. Zakas が2026年12月2日に公開した、[ESLint](/eslint) のコアを作り直す計画である[^discussion]。ESLint チームがこれまでに議論してきたアイデアを1つの一覧にまとめたもので、Zakas は中身に新しいものはないと述べている[^discussion]。

## 背景

ESLint はボランティアが空き時間に保守しているため、大きな変更が難しかった[^discussion]。アイデアは時間より多く、それらを作れば日々の保守の時間が削られていた[^discussion]。Zakas は、AI によってチームがより多くのことをできるようになったことを、この計画を書いた理由に挙げている[^discussion]。

## 項目

計画は10の項目からなる[^discussion]。

1. TypeScript ツールキット。コアを JavaScript しか扱えないツールから移し、TypeScript を別の言語として扱うのではなく、土台のツールチェーンに組み込む。これまでは [typescript-eslint](/typescript-eslint) がこの制約を回避してきた。最初の部分はすでに RFC として進んでいる[^rfc-153]。
2. 実行環境の認識。ESLint はコマンドライン、コミット前のチェック、CI、エディタの中の4通りで動き、それぞれ性能への要求が異なる。ルールとプラグインは「セッション」に問い合わせて、どの環境で動いているかを知ることができる。
3. 非同期のコア。ルールを非同期にし、重い処理を必要になるまで遅らせる。パースも非同期にし、より速くパースできる外部プログラムを ESLint から呼べるようにする。
4. インポートの追跡。ファイルを正確にリントするため、値と型のインポートをたどる。CSS のインポートも同様である。
5. プロジェクトの認識。プロジェクトのルートと全体の形を把握し、依存関係のグラフを作って、ルートからインポートをたどる。これにより [eslint-plugin-import](/eslint-plugin-import) のチェックを効率よく実装できる。Zakas は、JavaScript が JavaScript 以外のファイルをインポートできるようになったため、これが難しくなっていると指摘している。
6. プロジェクト単位のルール。複数のファイルにまたがり、実行の最後に結果を報告するルールである。インポートが本当に使われていないか、CSS のクラスが重複して定義されていないかといったチェックに使う。
7. 依存関係を考慮したキャッシュ。ファイルをその依存先と一緒にキャッシュし、依存先が変わったら依存元のキャッシュを無効にする。現在キャッシュできない eslint-plugin-import と、型情報を使う typescript-eslint のルールの結果が対象である。
8. ルールの能力宣言。ルールが型情報、スコープ、コードパスなど何を使うかを宣言する。ESLint はルールの実行順を最適化し、どのルールも使わない計算を省ける。現在はすべてのルールが、ファイルの情報がすべて揃うまで待っている。
9. プラグインのライフサイクルフック。言語プラグインがリントの開始と終了を知り、依存関係など自分のファイル形式についての情報を渡せるようにする。
10. 性能の改善。計画全体の前提となる要件で、現在 ESLint を遅くしているものを取り除くことを目標とする。

## 今後

Zakas は、この計画はまだ作業量が多く、時間がかかると書いている[^discussion]。チームは計画を少しずつ、前の成果の上に積み重ねる形で届けることを目指している[^discussion]。また Zakas は、資金が増えればチームがプロジェクトに使える時間が増えるとして、読者に勤め先から ESLint へ寄付するよう働きかけることを求めている[^discussion]。

## 関連項目

- [Oxlint](/oxlint)
- [tsgolint](/tsgolint)
- [TypeScript 7](/typescript-7)
- [AI時代のリントプリセット](/ai-era-lint-presets)

[^discussion]: Nicholas C. Zakas「[ESLint Modernization Plan](https://github.com/eslint/eslint/discussions/21623)」eslint/eslint Discussions、2026年12月2日。2026年12月3日に閲覧。

[^rfc-153]: eslint/rfcs「[Pull Request #153](https://github.com/eslint/rfcs/pull/153)」。2026年12月3日に閲覧。
