/** @hime5 portfolio.project.projects.project-link */
export type ProjectLink = Readonly<{ label: string; href: string }>;

/** @hime5 portfolio.project.projects.blog-ref */
export type BlogRef = Readonly<{ category: "slog"; slug: string }>;

/** @hime5 portfolio.projects.project-tags */
const projectTags = ["site", "package", "plugin", "app", "mcp", "skill"] as const;

export type ProjectTag = (typeof projectTags)[number];

/** @hime5 portfolio.project.projects.project */
export type Project = Readonly<{
  name: string;
  tags: readonly ProjectTag[];
  description: string;
  href: string;
  links: readonly ProjectLink[];
  blogs: readonly BlogRef[];
}>;

/** @hime5 portfolio.projects.site */
const SITE = "https://masseater.dev";

/** @hime5 portfolio.projects.github */
const GITHUB = "https://github.com/masseater";

/** @hime5 portfolio.projects.npm */
const NPM = "https://www.npmjs.com/package";

/** @hime5 portfolio.projects.source */
const SOURCE = `${GITHUB}/masseater.dev/tree/main`;

const npm = (name: string): ProjectLink => ({ label: "npm", href: `${NPM}/${name}` });

const blog = (slug: string): BlogRef => ({ category: "slog", slug });

/** @hime5 portfolio.projects.projects */
export const projects: readonly Project[] = [
  {
    name: "Pod Rattle",
    tags: ["site", "plugin"],
    description: "紐で吊った殻がぶつかる音を、録音を使わず物理演算とモーダル合成で鳴らすシンセ",
    href: `${SITE}/pod-rattle/`,
    links: [{ label: "VST3・CLAP", href: `${SOURCE}/apps/pod-rattle-plugin` }],
    blogs: [],
  },
  {
    name: "夕景カット撮影ラボ",
    tags: ["site"],
    description: "アニメの「撮影」が 1 カットに何をしているかを、工程を切り替えて確かめるページ",
    href: `${SITE}/satsuei-lab/`,
    links: [],
    blogs: [],
  },
  {
    name: "背面打ちスプリットパッド",
    tags: ["site"],
    description: "ABXY と十字キーを背面に移した、左右分離型コントローラーの 3D モデル",
    href: `${SITE}/split-pad/`,
    links: [],
    blogs: [],
  },
  {
    name: "サムネのモザイクアート",
    tags: ["site"],
    description:
      "キャラクターの絵を、そのキャラクターを使った動画のサムネイルだけで描くモザイクアート",
    href: `${SITE}/mosaic/`,
    links: [],
    blogs: [],
  },
  {
    name: "メドDB",
    tags: ["site"],
    description: "ニコメドや合作動画で使われた曲と動画を逆引きするデータベース",
    href: "https://med-db.masseater.dev",
    links: [],
    blogs: [],
  },
  {
    name: "nimado",
    tags: ["site"],
    description: "ニコニコ動画と YouTube の再生数を曲ごとに並べる一覧",
    href: `${SITE}/nimado/`,
    links: [],
    blogs: [],
  },
  {
    name: "mirucord",
    tags: ["site", "mcp"],
    description:
      "自分が入っている Discord サーバーの過去の会話を、AI から探して読める MCP サーバー",
    href: "https://mirucord.masseater.dev",
    links: [],
    blogs: [],
  },
  {
    name: "injection-bisect",
    tags: ["site", "package"],
    description:
      "AI に渡す文書に紛れたプロンプトインジェクションを、decision モデルで見つけて場所を示す",
    href: `${SITE}/injection-bisect/`,
    links: [npm("@r_masseater/injection-bisect")],
    blogs: [blog("injection-bisect")],
  },
  {
    name: "ocr-decide",
    tags: ["site"],
    description: "請求書を OCR で読んだ断片を、decision モデルでどの項目かに割り当てる",
    href: `${SITE}/ocr-decide/`,
    links: [],
    blogs: [],
  },
  {
    name: "decision-bench",
    tags: ["site"],
    description: "decision model が日本語のタスクをどれだけ正しく判定できるかのリーダーボード",
    href: `${SITE}/decision-bench/`,
    links: [],
    blogs: [blog("mst-ja-decision-bench")],
  },
  {
    name: "rpp-kit",
    tags: ["site"],
    description: "REAPER のプロジェクトファイル（.rpp）を TypeScript から直接読むキット",
    href: `${SITE}/rpp-kit/`,
    links: [],
    blogs: [],
  },
  {
    name: "aredoko",
    tags: ["app"],
    description: "Unity エディタの中で、アセットを見た目の言葉で探す検索",
    href: `${GITHUB}/aredoko`,
    links: [],
    blogs: [],
  },
  {
    name: "yakusu",
    tags: ["app"],
    description: "PLaMo 3 Translate を手元の PC で動かし、文章を外へ出さずに訳すデスクトップアプリ",
    href: `${GITHUB}/yakusu`,
    links: [],
    blogs: [],
  },
  {
    name: "konomi",
    tags: ["mcp"],
    description:
      "見た動画・聴いた曲・高評価を自分の Cloudflare に集め、AI が MCP で読めるようにする",
    href: `${GITHUB}/konomi`,
    links: [],
    blogs: [],
  },
  {
    name: "lint-kit",
    tags: ["package"],
    description:
      "decision モデルが判定する Oxlint ルールなど、TypeScript のリポジトリ向けの lint の道具",
    href: `${GITHUB}/lint-kit`,
    links: [npm("@r_masseater/oxlint-plugin-decision")],
    blogs: [],
  },
  {
    name: "cc-jev-teacher",
    tags: ["plugin"],
    description: "Claude Code が仕事を終える前に「終わった」と報告するのを止めるプラグイン",
    href: `${GITHUB}/cc-jev-teacher`,
    links: [],
    blogs: [],
  },
  {
    name: "vitest-otlp",
    tags: ["package"],
    description: "テスト中に届いた OTLP のトレース・メトリクス・ログを Vitest で確かめるプラグイン",
    href: `${NPM}/@r_masseater/workers-otel`,
    links: [],
    blogs: [],
  },
  {
    name: "web-vitals-flow",
    tags: ["package"],
    description: "ページの読み込みとリンクでの遷移の Web Vitals を、Lighthouse の user flow で測る",
    href: `${NPM}/@r_masseater/web-vitals-flow`,
    links: [],
    blogs: [],
  },
  {
    name: "workers-tracing",
    tags: ["package"],
    description:
      "Cloudflare Workers が記録したスパンを読み戻し、期待したスパンが欠けると CI を落とす",
    href: `${NPM}/@r_masseater/workers-tracing`,
    links: [],
    blogs: [],
  },
  {
    name: "sloppedia",
    tags: ["package"],
    description: "Markdown で書く個人の百科事典を Wikipedia 風の見た目にする部品",
    href: "https://masseater.dev/sloppedia/",
    links: [],
    blogs: [],
  },
  {
    name: "skills",
    tags: ["skill"],
    description: "自分のリポジトリで共通に使うエージェントスキル",
    href: `${GITHUB}/skills`,
    links: [],
    blogs: [],
  },
  {
    name: "masseater.dev",
    tags: ["site"],
    description: "このサイトのソース",
    href: `${GITHUB}/masseater.dev`,
    links: [],
    blogs: [],
  },
];
