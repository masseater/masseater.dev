import type { Html } from "@effect/ui/html";
import { Button } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import { refsLabel, sectionId, topicsOf } from "#/entities/watashi/index.ts";
import type {
  ProfileLineValue,
  ProfileSearchValue,
  ProfileSectionValue,
  ProfileTopicValue,
} from "#/entities/watashi/index.ts";
import { Card } from "#/shared/ui/index.ts";

import { ProfileLink } from "./profile-link.ts";
import { ProfileMessage } from "./profile-message.ts";
import type { ProfileMessageValue } from "./profile-message.ts";

type Msg = ProfileMessageValue;

const TEXT = {
  english: "English",
  japanese: "日本語",
  lang: "言語",
  copy: "コピー",
  empty: "まだ作られていない",
} as const;

const TAB =
  "text-muted-foreground hover:text-foreground aria-[current=page]:border-foreground aria-[current=page]:text-foreground -mb-px border-b-4 border-transparent pb-2 text-sm font-bold";

const Refs = ({
  html,
  line,
}: Readonly<{ html: Html.H<Msg>; line: ProfileLineValue }>): HtmlElement<Msg, "span"> | null =>
  pipe(
    Option.liftPredicate(line.refs, Arr.isReadonlyArrayNonEmpty),
    Option.map((refs) =>
      html.span.class("text-muted-foreground ml-2 text-xs tabular-nums").children(refsLabel(refs)),
    ),
    Option.getOrNull,
  );

const LineItem = ({
  html,
  line,
}: Readonly<{ html: Html.H<Msg>; line: ProfileLineValue }>): HtmlElement<Msg, "li"> =>
  html.li.key(line.text).class("text-sm leading-relaxed").children(line.text, Refs({ html, line }));

const lineItems = ({
  html,
  lines,
}: Readonly<{
  html: Html.H<Msg>;
  lines: readonly ProfileLineValue[];
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    lines,
    Arr.map((line) => LineItem({ html, line })),
  );

const LineList = ({
  html,
  lines,
}: Readonly<{
  html: Html.H<Msg>;
  lines: readonly ProfileLineValue[];
}>): HtmlElement<Msg, "ul"> | null =>
  pipe(
    Option.liftPredicate(lines, Arr.isReadonlyArrayNonEmpty),
    Option.map((some) =>
      html.ul
        .class("flex flex-col gap-1.5")
        .attr("role", "list")
        .children(lineItems({ html, lines: some })),
    ),
    Option.getOrNull,
  );

const TopicBlock = ({
  html,
  topic,
}: Readonly<{ html: Html.H<Msg>; topic: ProfileTopicValue }>): HtmlElement<Msg, "div"> =>
  html.div
    .key(topic.title)
    .class("mt-2 flex flex-col gap-1.5")
    .children(
      html.h3.class("text-std-16B-170").children(topic.title),
      LineList({ html, lines: topic.lines }),
    );

const SectionBlock = ({
  html,
  section,
}: Readonly<{ html: Html.H<Msg>; section: ProfileSectionValue }>): HtmlElement<Msg, "section"> => {
  const topics = pipe(
    topicsOf(section),
    Arr.map((topic) => TopicBlock({ html, topic })),
  );
  return html.section
    .key(section.title)
    .class("flex flex-col gap-2")
    .attr("aria-labelledby", sectionId(section.title))
    .children(
      html.h2
        .class("text-std-18B-160 border-b pb-1")
        .attr("id", sectionId(section.title))
        .children(section.title),
      LineList({ html, lines: section.lines }),
      ...topics,
    );
};

const LangTabs = ({
  html,
  search,
}: Readonly<{ html: Html.H<Msg>; search: ProfileSearchValue }>): HtmlElement<Msg, "nav"> => {
  const japanese = search.lang === "ja";
  const scope = { scope: search.scope };
  return html.nav
    .class("flex gap-6")
    .attr("aria-label", TEXT.lang)
    .children(
      ProfileLink({ html, search: scope, current: !japanese, style: TAB }).children(TEXT.english),
      ProfileLink({
        html,
        search: { ...scope, lang: "ja" },
        current: japanese,
        style: TAB,
      }).children(TEXT.japanese),
    );
};

const CopyBar = ({
  html,
  notice,
}: Readonly<{ html: Html.H<Msg>; notice: string }>): HtmlElement<Msg, "div"> => {
  const copy = Button({
    html,
    variant: "outline",
    size: "sm",
    onPress: ProfileMessage.ClickedCopy(),
  })
    .attr("type", "button")
    .children(TEXT.copy);
  return html.div
    .class("mb-2 flex items-center gap-2")
    .children(html.output.class("text-muted-foreground text-xs").children(notice), copy);
};

const SectionBlocks = ({
  html,
  sections,
}: Readonly<{
  html: Html.H<Msg>;
  sections: readonly ProfileSectionValue[];
}>): HtmlElement<Msg, "div"> =>
  html.div.class("flex flex-col gap-6").children(
    pipe(
      sections,
      Arr.map((section) => SectionBlock({ html, section })),
    ),
  );

/** @stability experimental */
export const ProfileDocument = ({
  html,
  sections,
  search,
  notice,
}: Readonly<{
  html: Html.H<Msg>;
  sections: readonly ProfileSectionValue[];
  search: ProfileSearchValue;
  notice: string;
}>): HtmlElement<Msg, "section"> =>
  Card(html).children(
    html.header
      .class("flex items-end justify-between gap-4 border-b")
      .children(LangTabs({ html, search }), CopyBar({ html, notice })),
    Arr.match(sections, {
      onEmpty: () => html.p.class("text-muted-foreground text-sm").children(TEXT.empty),
      onNonEmpty: (some) => SectionBlocks({ html, sections: some }),
    }),
  );
