import { siBluesky, siX } from "simple-icons";

import { BASE_PATH, SITE_ORIGIN } from "#/config/index.ts";

/** @hime5 mosaic.share.share-target */
export interface ShareTarget {
  readonly name: string;
  readonly path: string;
  readonly href: (text: string) => string;
}

/** @hime5 mosaic.share.share-targets */
export const SHARE_TARGETS: readonly ShareTarget[] = [
  {
    name: siX.title,
    path: siX.path,
    href: (text) => `https://x.com/intent/post?text=${encodeURIComponent(text)}`,
  },
  {
    name: siBluesky.title,
    path: siBluesky.path,
    href: (text) => `https://bsky.app/intent/compose?text=${encodeURIComponent(text)}`,
  },
];

export const shareText = ({ slug, seed }: Readonly<{ slug: string; seed: number }>): string =>
  `${slug}.mosaic ${SITE_ORIGIN}${BASE_PATH}/${slug}?seed=${seed}`;
