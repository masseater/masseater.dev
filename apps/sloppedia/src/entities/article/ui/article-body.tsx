import { markdownComponents } from "@masseater.dev/entry-markdown/ui";
import { Option } from "effect";
import type { MDXComponents, MDXModule } from "mdx/types";
import { Suspense, use } from "react";
import type { ReactNode } from "react";

import { findBody, findLoadedBody } from "#/entities/article/api/body.ts";

import { WikiLink } from "./wiki-link.tsx";

const components: MDXComponents = { ...markdownComponents, WikiLink };

const LoadedBody = ({
  slug,
  load,
}: Readonly<{ slug: string; load: () => Promise<MDXModule> }>): ReactNode => {
  const { default: Body } = Option.getOrElse(findLoadedBody(slug), () => use(load()));
  return <Body components={components} />;
};

export const ArticleBody = ({ slug }: Readonly<{ slug: string }>): ReactNode =>
  Option.match(findBody(slug), {
    onNone: () => false,
    onSome: (load) => (
      <Suspense>
        <LoadedBody load={load} slug={slug} />
      </Suspense>
    ),
  });
