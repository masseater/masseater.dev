import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 mcp-portal.app-name.app-name */
const APP_NAME = "mcp-portal";

export const { prefix: PREFIX } = appNamed(APP_NAME);
