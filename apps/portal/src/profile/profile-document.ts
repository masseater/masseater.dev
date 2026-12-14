import { Button } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { Card } from "#/ui/index.ts";
import { refsLabel, sectionId, topicsOf } from "#/watashi/index.ts";
import type {
  ProfileLineValue,
  ProfileSearchValue,
  ProfileSectionValue,
  ProfileTopicValue,
} from "#/watashi/index.ts";

import { ProfileLink } from "./profile-link.ts";
import { ProfileMessage } from "./profile-message.ts";
import type { ProfileMessageValue } from "./profile-message.ts";

/** @hime5 portal.profile-document.tab */
const TAB =
  "text-muted-foreground hover:text-foreground aria-[current=page]:border-foreground aria-[current=page]:text-foreground -mb-px border-b-4 border-transparent pb-2 text-sm font-bold";

const Refs = ({
  html,
  line,
}: Readonly<{ html: Html.H<ProfileMessageValue>; line: ProfileLineValue }>): HtmlElement<
  ProfileMessageValue,
  "span"
> | null =>
  pipe(
    Option.liftPredicate(line.refs, Arr.isReadonlyArrayNonEmpty),
    Option.map((refs) =>
      html.span.class("text-muted-foreground ms-2 text-xs tabular-nums").children(refsLabel(refs)),
    ),
    Option.getOrNull,
  );

const LineItem = ({
  html,
  line,
}: Readonly<{ html: Html.H<ProfileMessageValue>; line: ProfileLineValue }>): HtmlElement<
  ProfileMessageValue,
  "li"
> =>
  html.li.key(line.text).class("text-sm leading-relaxed").children(line.text, Refs({ html, line }));

const lineItems = ({
  html,
  lines,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  lines: readonly ProfileLineValue[];
}>): readonly HtmlElement<ProfileMessageValue, "li">[] =>
  pipe(
    lines,
    Arr.map((line) => LineItem({ html, line })),
  );

const LineList = ({
  html,
  lines,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  lines: readonly ProfileLineValue[];
}>): HtmlElement<ProfileMessageValue, "ul"> | null =>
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
}: Readonly<{ html: Html.H<ProfileMessageValue>; topic: ProfileTopicValue }>): HtmlElement<
  ProfileMessageValue,
  "div"
> =>
  html.div
    .key(topic.title)
    .class("mt-2 flex flex-col gap-1.5")
    .children(
      html.h3.class("text-std-16B-170").children(verbatim(topic.title)),
      LineList({ html, lines: topic.lines }),
    );

const SectionBlock = ({
  html,
  section,
}: Readonly<{ html: Html.H<ProfileMessageValue>; section: ProfileSectionValue }>): HtmlElement<
  ProfileMessageValue,
  "section"
> => {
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
        .children(verbatim(section.title)),
      LineList({ html, lines: section.lines }),
      ...topics,
    );
};

const LangTabs = ({
  html,
  search,
}: Readonly<{ html: Html.H<ProfileMessageValue>; search: ProfileSearchValue }>): HtmlElement<
  ProfileMessageValue,
  "nav"
> => {
  const japanese = search.lang === "ja";
  const scope = { scope: search.scope };
  return html.nav
    .class("flex gap-6")
    .attr("aria-label", messages.text("profileDocumentLang"))
    .children(
      ProfileLink({ html, search: scope, current: !japanese, style: TAB }).children(
        messages.text("profileDocumentEnglish"),
      ),
      ProfileLink({
        html,
        search: { ...scope, lang: "ja" },
        current: japanese,
        style: TAB,
      }).children(messages.text("profileDocumentJapanese")),
    );
};

const CopyBar = ({
  html,
  notice,
}: Readonly<{ html: Html.H<ProfileMessageValue>; notice: string }>): HtmlElement<
  ProfileMessageValue,
  "div"
> => {
  const copy = Button({
    html,
    variant: "outline",
    size: "sm",
    onPress: ProfileMessage.ClickedCopy(),
  })
    .attr("type", "button")
    .children(messages.text("profileDocumentCopy"));
  return html.div
    .class("mb-2 flex items-center gap-2")
    .children(html.output.class("text-muted-foreground text-xs").children(notice), copy);
};

const SectionBlocks = ({
  html,
  sections,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  sections: readonly ProfileSectionValue[];
}>): HtmlElement<ProfileMessageValue, "div"> =>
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
  html: Html.H<ProfileMessageValue>;
  sections: readonly ProfileSectionValue[];
  search: ProfileSearchValue;
  notice: string;
}>): HtmlElement<ProfileMessageValue, "section"> =>
  Card(html).children(
    html.header
      .class("flex items-end justify-between gap-4 border-b")
      .children(LangTabs({ html, search }), CopyBar({ html, notice })),
    Arr.match(sections, {
      onEmpty: () =>
        html.p
          .class("text-muted-foreground text-sm")
          .children(messages.text("profileDocumentEmpty")),
      onNonEmpty: (some) => SectionBlocks({ html, sections: some }),
    }),
  );
