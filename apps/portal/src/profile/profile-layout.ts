import { Split } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { scopesOf, sectionsOf } from "#/watashi/index.ts";
import type { ProfileSearchValue, ProfileValue } from "#/watashi/index.ts";

import { ProfileAside } from "./profile-aside.ts";
import { ProfileDocument } from "./profile-document.ts";
import type { ProfileMessageValue } from "./profile-message.ts";

/** @stability experimental */
export const ProfileLayout = ({
  html,
  profile,
  search,
  notice,
}: Readonly<{
  html: Html.H<ProfileMessageValue>;
  profile: ProfileValue;
  search: ProfileSearchValue;
  notice: string;
}>): HtmlElement<ProfileMessageValue, "div"> => {
  const sections = sectionsOf(search)(profile);
  const scopes = scopesOf(profile.sections);
  return Split(html.div, { gap: "lg", side: "end", width: "sm" }).children(
    ProfileDocument({ html, sections, search, notice }),
    ProfileAside({ html, builtAt: profile.builtAt, scopes, sections, search }),
  );
};
