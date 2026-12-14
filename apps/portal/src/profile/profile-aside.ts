import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Predicate, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { jstMinute } from "#/model/index.ts";
import { sectionId } from "#/watashi/index.ts";
import type { ProfileSearchValue, ProfileSectionValue } from "#/watashi/index.ts";

import { ProfileLink } from "./profile-link.ts";
import type { ProfileMessageValue } from "./profile-message.ts";

/** @hime5 portal.profile-aside.scope-pill */
const SCOPE_PILL =
  "hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-bold block rounded-md px-3 py-1.5 text-sm";

/** @hime5 portal.profile-aside.nav-title */
const NAV_TITLE = "text-muted-foreground px-3 text-xs font-bold";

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
}>): HtmlElement<ProfileMessageValue, "li"> =>
  html.li
    .key(label)
    .children(ProfileLink({ html, search, current, style: SCOPE_PILL }).children(label));

const scopeItems = ({
  html,
  scopes,
  search,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  scopes: readonly string[];
  search: ProfileSearchValue;
}>): readonly HtmlElement<ProfileMessageValue, "li">[] =>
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
}>): HtmlElement<ProfileMessageValue, "nav"> => {
  const all = ScopeItem({
    html,
    label: messages.text("profileAsideAll"),
    search: { lang: search.lang },
    current: Predicate.isUndefined(search.scope),
  });
  const items = html.ul
    .class("flex flex-col gap-0.5")
    .children(all, ...scopeItems({ html, scopes, search }));
  return html.nav
    .class("flex flex-col gap-1")
    .attr("aria-label", messages.text("profileAsideScope"))
    .children(html.p.class(NAV_TITLE).children(messages.text("profileAsideScope")), items);
};

const TocNav = ({
  html,
  sections,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  sections: readonly ProfileSectionValue[];
}>): HtmlElement<ProfileMessageValue, "nav"> => {
  const links = pipe(
    sections,
    Arr.map((section) =>
      html.a
        .key(section.title)
        .class("hover:bg-accent rounded-md px-3 py-1 text-sm")
        .attr("href", `#${sectionId(section.title)}`)
        .children(verbatim(section.title)),
    ),
  );
  return html.nav
    .class("flex flex-col gap-1")
    .attr("aria-label", messages.text("profileAsideToc"))
    .children(html.p.class(NAV_TITLE).children(messages.text("profileAsideToc")), ...links);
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
}>): HtmlElement<ProfileMessageValue, "aside"> => {
  const built = messages.text("builtAt", { time: verbatim(jstMinute(builtAt)) });
  return html.aside
    .class("bg-card flex flex-col gap-5 rounded-xl border p-4 lg:sticky lg:top-20")
    .children(
      ScopeNav({ html, scopes, search }),
      TocNav({ html, sections }),
      html.p.class("text-muted-foreground text-xs tabular-nums").children(built),
    );
};
