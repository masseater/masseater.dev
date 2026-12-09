import { Schema } from "effect";
import type { SchemaAST } from "effect";

/** @hime5 sundries.sloppedia-input.max-title */
const MAX_TITLE = 60;

/** @hime5 sundries.sloppedia-input.max-description */
const MAX_DESCRIPTION = 120;

/** @hime5 sundries.sloppedia-input.max-tags */
const MAX_TAGS = 5;

/** @hime5 sundries.sloppedia-input.max-infobox */
const MAX_INFOBOX = 10;

/** @hime5 sundries.sloppedia-input.slug */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** @hime5 sundries.sloppedia-input.sentence-end */
const SENTENCE_END = /[。！？]$/u;

/** @hime5 sundries.sloppedia-input.bare-url */
const BARE_URL = /(?<!\]\()https?:\/\//u;

/** @hime5 sundries.sloppedia-input.mdx-syntax */
const MDX_SYNTAX = /[{}<]/u;

/** @hime5 sundries.sloppedia-input.markdown-link */
const MARKDOWN_LINK = /\[[^\]]*\]\(/u;

/** @hime5 sundries.sloppedia-input.numeric-footnote */
const NUMERIC_FOOTNOTE = /\[\^\d+\]/u;

/** @hime5 sundries.sloppedia-input.top-heading */
const TOP_HEADING = /^#\s/mu;

/** @hime5 sundries.sloppedia-input.bold-lead */
const BOLD_LEAD = /^\s*\*\*/u;

/** @hime5 sundries.sloppedia-input.web-url */
const WEB_URL = /^https?:\/\//u;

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
  requires((text) => SENTENCE_END.test(text), "文末は「。」で終える"),
  rejects((text) => BARE_URL.test(text), "リンクや記号を入れない"),
  rejects((text) => MDX_SYNTAX.test(text), "リンクや記号を入れない"),
  rejects((text) => MARKDOWN_LINK.test(text), "リンクや記号を入れない"),
).annotate({ description: "One plain sentence for the index and OGP" });

/** @hime5 sundries.edit-sloppedia.sloppedia-input.body */
const Body = Schema.NonEmptyString.check(
  rejects((text) => TOP_HEADING.test(text), "見出しは##から使う。#は記事名が使う"),
  rejects((text) => BOLD_LEAD.test(text), "冒頭の題名を太字にしない"),
  rejects((text) => BARE_URL.test(text), "URLは[語](URL)の形で埋め込む"),
  rejects((text) => MDX_SYNTAX.test(text), "{ } < はMDXとして解釈されるので使えない"),
  rejects((text) => NUMERIC_FOOTNOTE.test(text), "脚注のラベルは番号でなく名前にする"),
).annotate({
  description:
    "Japanese Markdown in encyclopedic である style, without frontmatter or the title heading. Open by defining the subject with the title as subject. Cite facts with named footnotes like [^webdev], defined at the end with the author, linked title and outlet. Attribute the owner's opinions (Sloppediaの持ち主のmasseaterは〜と考えている) and never give your own. Use ## and ### sections and tables for comparisons. Link other articles as [語](/<slug>), even unwritten ones",
});

/** @hime5 sundries.edit-sloppedia.sloppedia-input.href */
const Href = Schema.String.check(Schema.isPattern(WEB_URL));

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
