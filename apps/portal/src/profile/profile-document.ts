import { refsLabel } from "@masseater.dev/user-md";
import { verbatim } from "@r_masseater/plover";
import { Badge, Button, Cluster, Heading, List, Stack, Text } from "@r_masseater/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { Card } from "#/ui/index.ts";
import { sectionId, topicsOf } from "#/watashi/index.ts";
import type {
  ProfileLineValue,
  ProfileSearchValue,
  ProfileSectionValue,
  ProfileTopicValue,
} from "#/watashi/index.ts";

import { ProfileLink } from "./profile-link.ts";
import { ProfileMessage } from "./profile-message.ts";
import type { ProfileMessageValue } from "./profile-message.ts";

const Refs = ({
  html,
  line,
}: Readonly<{ html: Html.H<ProfileMessageValue>; line: ProfileLineValue }>): ReturnType<
  Html.H<ProfileMessageValue>["span"]["attr"]
> | null =>
  pipe(
    Option.liftPredicate(line.refs, Arr.isReadonlyArrayNonEmpty),
    Option.map((refs) =>
      Text(html.span, { size: "xs", quiet: true, numeric: true }).children(refsLabel(refs)),
    ),
    Option.getOrNull,
  );

const LineItem = ({
  html,
  line,
}: Readonly<{ html: Html.H<ProfileMessageValue>; line: ProfileLineValue }>): ReturnType<
  Html.H<ProfileMessageValue>["li"]["attr"]
> =>
  Cluster(Text(html.li.key(line.text), { size: "sm" }), { gap: "sm", align: "baseline" }).children(
    verbatim(line.text),
    Refs({ html, line }),
  );

const lineItems = ({
  html,
  lines,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  lines: readonly ProfileLineValue[];
}>): readonly ReturnType<Html.H<ProfileMessageValue>["li"]["attr"]>[] =>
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
}>): ReturnType<Html.H<ProfileMessageValue>["ul"]["attr"]> | null =>
  pipe(
    Option.liftPredicate(lines, Arr.isReadonlyArrayNonEmpty),
    Option.map((some) =>
      List(html.ul, { gap: "xs" })
        .attr("role", "list")
        .children(lineItems({ html, lines: some })),
    ),
    Option.getOrNull,
  );

const TopicBlock = ({
  html,
  topic,
}: Readonly<{ html: Html.H<ProfileMessageValue>; topic: ProfileTopicValue }>): ReturnType<
  Html.H<ProfileMessageValue>["div"]["attr"]
> =>
  Stack(html.div.key(topic.title), { gap: "xs" }).children(
    Heading(html, { level: 3, size: "sm" }).children(verbatim(topic.title)),
    LineList({ html, lines: topic.lines }),
  );

const SectionBlock = ({
  html,
  section,
}: Readonly<{ html: Html.H<ProfileMessageValue>; section: ProfileSectionValue }>): ReturnType<
  Html.H<ProfileMessageValue>["section"]["attr"]
> => {
  const topics = pipe(
    topicsOf(section),
    Arr.map((topic) => TopicBlock({ html, topic })),
  );
  return Stack(html.section.key(section.title), { gap: "sm" })
    .attr("aria-labelledby", sectionId(section.title))
    .children(
      Heading(html, { level: 2, size: "md" })
        .attr("id", sectionId(section.title))
        .children(verbatim(section.title)),
      LineList({ html, lines: section.lines }),
      ...topics,
    );
};

const LangTabs = ({
  html,
  search,
}: Readonly<{ html: Html.H<ProfileMessageValue>; search: ProfileSearchValue }>): ReturnType<
  Html.H<ProfileMessageValue>["nav"]["attr"]
> => {
  const japanese = search.lang === "ja";
  const scope = { scope: search.scope };
  return Cluster(html.nav, { gap: "xs" })
    .attr("aria-label", messages.text("profileDocumentLang"))
    .children(
      Badge(ProfileLink({ html, search: scope, current: !japanese }), { outline: true }).children(
        messages.text("profileDocumentEnglish"),
      ),
      Badge(ProfileLink({ html, search: { ...scope, lang: "ja" }, current: japanese }), {
        outline: true,
      }).children(messages.text("profileDocumentJapanese")),
    );
};

const CopyBar = ({
  html,
  notice,
}: Readonly<{ html: Html.H<ProfileMessageValue>; notice: string }>): ReturnType<
  Html.H<ProfileMessageValue>["div"]["attr"]
> => {
  const copy = Button(html, {
    variant: "outline",
    size: "sm",
    onPress: ProfileMessage.ClickedCopy(),
  }).children(messages.text("profileDocumentCopy"));
  return Cluster(html.div, { gap: "sm" }).children(
    Text(html.output, { size: "xs", quiet: true }).children(verbatim(notice)),
    copy,
  );
};

const SectionBlocks = ({
  html,
  sections,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  sections: readonly ProfileSectionValue[];
}>): ReturnType<Html.H<ProfileMessageValue>["div"]["attr"]> =>
  Stack(html.div, { gap: "lg" }).children(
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
}>): ReturnType<Html.H<ProfileMessageValue>["section"]["attr"]> =>
  Card(html).children(
    Cluster(html.header, { gap: "md", justify: "between" }).children(
      LangTabs({ html, search }),
      CopyBar({ html, notice }),
    ),
    Arr.match(sections, {
      onEmpty: () =>
        Text(html.p, { size: "sm", quiet: true }).children(messages.text("profileDocumentEmpty")),
      onNonEmpty: (some) => SectionBlocks({ html, sections: some }),
    }),
  );
