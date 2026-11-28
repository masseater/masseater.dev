import { appNamed } from "@masseater.dev/cloudflare-account/app-name";

export const APP_NAME = "masseater-dev-ai-produced";

export const { requireAppPrefix } = appNamed(APP_NAME);
