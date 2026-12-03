---
title: "ESLint近代化計画"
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

ESLint近代化計画は、メンテナーのNicholas C. Zakas氏が2026年12月2日に公開した[^discussion]、[ESLint](/eslint)のコアを再構築するための計画である。この計画は、ESLintチームが以前に議論したアイデアを1つのリストにまとめたものであり、Zakas氏によれば、この計画に実質的な新要素はないという[^discussion]。

## 背景

ESLintはボランティアが空き時間にメンテナンスしているため、大幅な変更を加えるのは困難だった[^discussion]。チームには時間よりもアイデアの方が多く、それらを形にすれば日々のメンテナンスに割く時間が削られていた[^discussion]。Zakas氏は、AIによってチームがより多くのことをできるようになったことが、この計画を策定した理由だと述べている[^discussion]。

## 項目

その計画には10項目ある[^discussion]。

1つ目は「TypeScriptツールキット」である。コア部分はJavaScriptのみを扱うツールから脱却し、TypeScriptは独立した言語ではなく、基盤となるツールチェーンの一部となる。[typescript-eslint](/typescript-eslint)はこれまでこうした制約を回避してきた。その第一段階は、すでにRFC[^rfc-153]として進められている。

2つ目は「環境認識」である。ESLintは、コマンドライン、プリコミットチェック、CI、およびエディタ内での4つの方法で動作する。それぞれパフォーマンス要件が異なる。ルールやプラグインは、「セッション」に対してどの環境で動作しているかを問い合わせることができる。

3つ目は「非同期コア」である。ルールを非同期にすることで、負荷の高い処理が必要な時まで待機させることができる。パースも非同期にでき、ESLintがより高速にパースできる外部プログラムを呼び出せるようになる。

4つ目は「インポートの追跡」である。ファイルを正確にリントするため、ESLintは値や型のインポートをたどる。CSSのインポートについても同様である。

5つ目は「プロジェクトの認識」である。ESLintはプロジェクトのルートとプロジェクトの構造を把握し、依存関係グラフを構築して、ルートからのインポートを追跡する。これにより、[eslint-plugin-import](/eslint-plugin-import)のチェックをより効率的に実行できるようになる。Zakasは、JavaScriptがJavaScript以外のファイルをインポートできるようになったため、これがより困難になっていると指摘している。

6つ目は「プロジェクトレベルのルール」である。ルールは複数のファイルにまたがり、実行終了時に結果を報告できる。インポートが本当に未使用であるか、あるいはCSSクラスが重複して定義されていないかなどの確認に使う。

7つ目は「依存関係を考慮したキャッシュ」である。ESLintはファイルとその依存関係をまとめてキャッシュするため、依存関係に変更が生じると、それに依存するファイルのキャッシュが無効になる。これにより、現在ではキャッシュできないeslint-plugin-importや型情報を使うtypescript-eslintルールの結果をキャッシュできるようになる。

8つ目は「ルールの機能宣言」である。ルールは、型情報、スコープ、コードパスなど、使用する内容を宣言する。これにより、ESLintはルールをより適切にスケジューリングでき、どのルールにも不要な計算をスキップできる。現在では、すべてのルールはファイルに関するすべての情報が揃うまで待機する。

9つ目は「プラグインのライフサイクルフック」である。言語プラグインは、リント実行の開始・終了タイミングを知り、依存関係などのファイルタイプに関する情報を提供できるようにする。

最後は「パフォーマンスの向上」である。これは計画全体の基本要件であり、現在のESLintの動作を鈍らせている要因を取り除くことを目的としている。

## 今後

Zakas氏は、計画はまだかなり手間がかかり、時間がかかるだろうと述べている[^discussion]。チームは、一つひとつの工程を積み重ねながら、段階的に成果を出したいと考えている[^discussion]。また、資金が増えればプロジェクトに充てられる時間も増えるため、読者に対し、勤め先の企業がESLintのスポンサーになるよう働きかけることを求めている[^discussion]。

## 関連項目

- [Oxlint](/oxlint)
- [tsgolint](/tsgolint)
- [TypeScript 7](/typescript-7)
- [AI時代のリントプリセット](/ai-era-lint-presets)

[^discussion]: Nicholas C. Zakas「[ESLint Modernization Plan](https://github.com/eslint/eslint/discussions/21623)」eslint/eslint Discussions、2026年12月2日。2026年12月3日に閲覧。

[^rfc-153]: eslint/rfcs「[Pull Request #153](https://github.com/eslint/rfcs/pull/153)」。2026年12月3日に閲覧。
