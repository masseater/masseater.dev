import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 task-cache.app-name.app-name */
export const APP_NAME = "masseater-dev-task-cache";

/** @hime5 task-cache.app-name.cache-host */
export const CACHE_HOST = "task-cache.masseater.dev";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
