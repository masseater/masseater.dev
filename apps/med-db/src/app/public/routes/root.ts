import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";
import { Option, Schema } from "effect";

import { NotFoundPage } from "#/app/public/ui/not-found-page.tsx";
import { RootLayout } from "#/app/public/ui/root-layout.tsx";
import { NO_HEAD, headOf } from "#/entities/catalog/index.ts";
import type { PageHead, PageMeta } from "#/entities/catalog/index.ts";
import { TextSearch } from "#/shared/lib/text-search.ts";

export const textSearch = Schema.toStandardSchemaV1(TextSearch);

export const headFrom =
  <Data>(describe: (data: Data) => PageMeta) =>
  ({ loaderData }: Readonly<{ loaderData?: Data }>): PageHead =>
    Option.match(Option.fromUndefinedOr(loaderData), {
      onNone: () => NO_HEAD,
      onSome: (data) => headOf(describe(data)),
    });

export const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});
