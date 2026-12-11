import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";
import type { SchemaAST } from "effect";
import type { Nodes, Root } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

/** @hime5 sundries.sloppedia-input.max-title */
const MAX_TITLE = 60;

/** @hime5 sundries.sloppedia-input.max-description */
const MAX_DESCRIPTION = 120;

/** @hime5 sundries.sloppedia-input.max-tags */
const MAX_TAGS = 5;

/** @hime5 sundries.sloppedia-input.max-infobox */
const MAX_INFOBOX = 10;

/** @hime5 sundries.sloppedia-input.top-heading-depth */
const TOP_HEADING_DEPTH = 1;

/** @hime5 sundries.sloppedia-input.single-child */
const SINGLE_CHILD = 1;

/** @hime5 sundries.sloppedia-input.slug */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** @hime5 sundries.sloppedia-input.digits */
const DIGITS = /^\d+$/u;

/** @hime5 sundries.sloppedia-input.sentence-ends */
const SENTENCE_ENDS: readonly string[] = ["。", "！", "？"];

/** @hime5 sundries.sloppedia-input.mdx-chars */
const MDX_CHARS: readonly string[] = ["{", "}", "<"];

/** @hime5 sundries.sloppedia-input.url-prefixes */
const URL_PREFIXES: readonly string[] = ["http://", "https://"];

/** @hime5 sundries.sloppedia-input.web-protocols */
const WEB_PROTOCOLS = new Set(["http:", "https:"]);

/** @hime5 sundries.sloppedia-input.markdown-parser */
const markdownParser = unified().use(remarkParse).use(remarkGfm);

const someNode = (node: Nodes, predicate: (candidate: Nodes) => boolean): boolean => {
  if (predicate(node)) {
    return true;
  }
  if ("children" in node) {
    const children: readonly Nodes[] = node.children;
    return pipe(
      children,
      Arr.some((child) => someNode(child, predicate)),
    );
  }
  return false;
};

const parseMarkdown = (text: string): Root => markdownParser.parse(text);

const hasSentenceEnd = (text: string): boolean =>
  pipe(
    SENTENCE_ENDS,
    Arr.some((end) => Str.endsWith(end)(text)),
  );

const hasMdxSyntax = (text: string): boolean =>
  pipe(
    MDX_CHARS,
    Arr.some((character) => Str.includes(character)(text)),
  );

const containsUrlPrefix = (text: string): boolean =>
  pipe(
    URL_PREFIXES,
    Arr.some((prefix) => Str.includes(prefix)(text)),
  );

const hasMarkdownLink = (text: string): boolean =>
  someNode(parseMarkdown(text), (node) => node.type === "link");

const hasTopHeading = (text: string): boolean =>
  someNode(
    parseMarkdown(text),
    (node) => node.type === "heading" && node.depth === TOP_HEADING_DEPTH,
  );

const hasBoldLead = (text: string): boolean =>
  Option.exists(
    Arr.head(parseMarkdown(text).children),
    (first) =>
      first.type === "paragraph" &&
      Option.exists(Arr.head(first.children), (inline) => inline.type === "strong"),
  );

const isAutolink = (node: Nodes): boolean =>
  node.type === "link" &&
  node.children.length === SINGLE_CHILD &&
  Option.exists(
    Arr.head(node.children),
    (child) => child.type === "text" && child.value === node.url,
  );

const hasBareUrl = (text: string): boolean =>
  someNode(
    parseMarkdown(text),
    (node) => isAutolink(node) || (node.type === "text" && containsUrlPrefix(node.value)),
  );

const hasNumericFootnote = (text: string): boolean =>
  someNode(
    parseMarkdown(text),
    (node) =>
      (node.type === "footnoteReference" || node.type === "footnoteDefinition") &&
      DIGITS.test(node.identifier),
  );

const isWebUrl = (text: string): boolean =>
  URL.canParse(text) && WEB_PROTOCOLS.has(new URL(text).protocol);

const requires = (matches: (text: string) => boolean, message: string): SchemaAST.Filter<string> =>
  Schema.makeFilter<string>((text) => matches(text) || message);

const rejects = (matches: (text: string) => boolean, message: string): SchemaAST.Filter<string> =>
  Schema.makeFilter<string>((text) => !matches(text) || message);

/** @hime5 sundries.edit-sloppedia.sloppedia-input.slug */
const Slug = Schema.String.check(Schema.isPattern(SLUG)).annotate({
  description:
    "The subject's English name in kebab-case, such as web-dev. Reuse the slug existing articles link to; an existing slug is rewritten",
});

/** @hime5 sundries.edit-sloppedia.sloppedia-input.title */
const Title = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_TITLE)).annotate({
  description: "The subject's official name",
});

/** @hime5 sundries.edit-sloppedia.sloppedia-input.description */
const Description = Schema.NonEmptyString.check(
  Schema.isMaxLength(MAX_DESCRIPTION),
  requires(hasSentenceEnd, "文末は「。」で終える"),
  rejects(containsUrlPrefix, "リンクや記号を入れない"),
  rejects(hasMdxSyntax, "リンクや記号を入れない"),
  rejects(hasMarkdownLink, "リンクや記号を入れない"),
).annotate({ description: "One plain sentence for the index and OGP" });

/** @hime5 sundries.edit-sloppedia.sloppedia-input.body */
const Body = Schema.NonEmptyString.check(
  rejects(hasTopHeading, "見出しは##から使う。#は記事名が使う"),
  rejects(hasBoldLead, "冒頭の題名を太字にしない"),
  rejects(hasBareUrl, "URLは[語](URL)の形で埋め込む"),
  rejects(hasMdxSyntax, "{ } < はMDXとして解釈されるので使えない"),
  rejects(hasNumericFootnote, "脚注のラベルは番号でなく名前にする"),
).annotate({
  description:
    "Japanese Markdown in encyclopedic である style, without frontmatter or the title heading. Open by defining the subject with the title as subject. Cite facts with named footnotes like [^webdev], defined at the end with the author, linked title and outlet. Attribute the owner's opinions (Sloppediaの持ち主のmasseaterは〜と考えている) and never give your own. Use ## and ### sections and tables for comparisons. Link other articles as [語](/<slug>), even unwritten ones",
});

/** @hime5 sundries.edit-sloppedia.sloppedia-input.href */
const Href = Schema.String.check(Schema.makeFilter(isWebUrl));

/** @hime5 sundries.edit-sloppedia.sloppedia-input.infobox-row */
const InfoboxRow = Schema.Struct({
  label: Schema.NonEmptyString.annotate({ description: "Such as 開発元" }),
  value: Schema.NonEmptyString,
  href: Schema.optionalKey(Href),
});

/** @hime5 sundries.edit-sloppedia.sloppedia-input.tags */
const Tags = Schema.Array(Schema.NonEmptyString).check(Schema.isMaxLength(MAX_TAGS));

/** @hime5 sundries.edit-sloppedia.sloppedia-input.infobox */
const Infobox = Schema.Array(InfoboxRow)
  .check(Schema.isMaxLength(MAX_INFOBOX))
  .annotate({ description: "Side facts box, for software, organizations and the like" });

/** @hime5 sundries.edit-sloppedia.sloppedia-input.article-input */
export const ArticleInput = Schema.Struct({
  slug: Slug,
  title: Title,
  description: Description,
  body: Body,
  tags: Schema.optionalKey(Tags),
  infobox: Schema.optionalKey(Infobox),
});
