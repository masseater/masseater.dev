import { site } from "#/shared/config/index.ts";
import { pageHead } from "#/shared/lib/index.ts";
import type { Head } from "#/shared/lib/index.ts";

export const songListHead: Head = pageHead({
  title: site.name,
  description: site.description,
  path: "/",
  type: "website",
  extra: [],
});
