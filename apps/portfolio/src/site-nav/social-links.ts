import { Array as Arr, String as Str, pipe } from "effect";

import { site } from "#/config/index.ts";

/**
 * @hime5 portfolio.site-nav.social-links.social-link
 * @stability experimental
 */
export type SocialLink = Readonly<{ label: string; href: string; transition: string }>;

/**
 * @hime5 portfolio.social-links.social-links
 * @stability experimental
 */
export const socialLinks: readonly SocialLink[] = pipe(
  site.links,
  Arr.map(({ label, href }) => ({ label, href, transition: `social-${Str.toLowerCase(label)}` })),
);
