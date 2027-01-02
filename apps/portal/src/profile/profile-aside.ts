import { verbatim } from "@r_masseater/plover";
import {
  Link,
  SidebarGroup,
  SidebarItem,
  Sticky,
  Stack,
  Surface,
  Text,
} from "@r_masseater/plover/ui";
import { Array as Arr, Predicate, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { jstMinute } from "#/show-time/index.ts";
import { sectionId } from "#/watashi/index.ts";
import type { ProfileSearchValue, ProfileSectionValue } from "#/watashi/index.ts";

import { ProfileLink } from "./profile-link.ts";
import type { ProfileMessageValue } from "./profile-message.ts";

type LocalizedText = ReturnType<typeof verbatim>;

const navTitle = (
  html: Html.H<ProfileMessageValue>,
  title: LocalizedText,
): ReturnType<Html.H<ProfileMessageValue>["p"]["attr"]> =>
  Text(html.p, { size: "xs", quiet: true, bold: true }).children(title);

const ScopeItem = ({
  html,
  label,
  search,
  current,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  label: string;
  search: ProfileSearchValue;
  current: boolean;
}>): ReturnType<Html.H<ProfileMessageValue>["li"]["attr"]> =>
  html.li.key(label).children(SidebarItem(ProfileLink({ html, search, current })).children(label));

const scopeItems = ({
  html,
  scopes,
  search,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  scopes: readonly string[];
  search: ProfileSearchValue;
}>): readonly ReturnType<Html.H<ProfileMessageValue>["li"]["attr"]>[] =>
  pipe(
    scopes,
    Arr.map((name) =>
      ScopeItem({
        html,
        label: name,
        search: { lang: search.lang, scope: name },
        current: search.scope === name,
      }),
    ),
  );

const ScopeNav = ({
  html,
  scopes,
  search,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  scopes: readonly string[];
  search: ProfileSearchValue;
}>): ReturnType<Html.H<ProfileMessageValue>["nav"]["attr"]> => {
  const all = ScopeItem({
    html,
    label: messages.text("profileAsideAll"),
    search: { lang: search.lang },
    current: Predicate.isUndefined(search.scope),
  });
  const items = SidebarGroup(html.ul).children(all, ...scopeItems({ html, scopes, search }));
  return Stack(html.nav, { gap: "xs" })
    .attr("aria-label", messages.text("profileAsideScope"))
    .children(navTitle(html, messages.text("profileAsideScope")), items);
};

const TocNav = ({
  html,
  sections,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  sections: readonly ProfileSectionValue[];
}>): ReturnType<Html.H<ProfileMessageValue>["nav"]["attr"]> => {
  const links = pipe(
    sections,
    Arr.map((section) =>
      SidebarItem(Link(html, { href: `#${sectionId(section.title)}` }).key(section.title)).children(
        verbatim(section.title),
      ),
    ),
  );
  return Stack(html.nav, { gap: "xs" })
    .attr("aria-label", messages.text("profileAsideToc"))
    .children(navTitle(html, messages.text("profileAsideToc")), ...links);
};

/** @stability experimental */
export const ProfileAside = ({
  html,
  builtAt,
  scopes,
  sections,
  search,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  builtAt: string;
  scopes: readonly string[];
  sections: readonly ProfileSectionValue[];
  search: ProfileSearchValue;
}>): ReturnType<Html.H<ProfileMessageValue>["aside"]["attr"]> => {
  const built = messages.text("builtAt", { time: verbatim(jstMinute(builtAt)) });
  return Stack(Sticky(Surface(html.aside, { padding: "md" })), { gap: "lg" }).children(
    ScopeNav({ html, scopes, search }),
    TocNav({ html, sections }),
    Text(html.p, { size: "xs", quiet: true, numeric: true }).children(built),
  );
};
