import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 holon-mcp.app-name.app-name */
export const APP_NAME = "masseater-dev-holon";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
