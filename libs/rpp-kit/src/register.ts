import { registerContentImport } from "@r_masseater/node-repo/mapped-import/node";

import { rppContent } from "#/content.ts";

/** @hime5 rpp-kit.register.content */
export const content = rppContent;

registerContentImport(content, import.meta.url);
