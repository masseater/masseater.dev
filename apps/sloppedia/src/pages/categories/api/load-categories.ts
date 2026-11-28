import type { Article } from "@masseater.dev/sloppedia";
import { Effect } from "effect";

import { allArticles } from "#/entities/article/index.ts";

export const loadCategories = (): Promise<readonly Article[]> => Effect.runPromise(allArticles);
