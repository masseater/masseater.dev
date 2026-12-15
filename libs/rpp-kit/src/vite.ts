import { contentImport, declarationPathOf } from "@r_masseater/node-repo/mapped-import/vite";
import type { Plugin } from "vite-plus";

import { EXTENSION, rppContent } from "#/content.ts";

export const declarationPath = declarationPathOf(EXTENSION);

export const rpp = (): Plugin => contentImport(rppContent);
