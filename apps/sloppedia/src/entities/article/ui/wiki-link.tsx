import { Option, pipe } from "effect";
import type { ReactNode } from "react";

import { hasArticle } from "#/entities/article/api/articles.ts";

export const WikiLink = ({
  slug,
  hash,
  children,
}: Readonly<{ slug: string; hash?: string; children: ReactNode }>): ReactNode => {
  if (!hasArticle(slug)) {
    return (
      <span className="text-wiki-link-new" title="未作成の記事">
        {children}
      </span>
    );
  }
  return (
    <a
      href={pipe(
        Option.fromUndefinedOr(hash),
        Option.match({
          onNone: () => `${import.meta.env.BASE_URL}${slug}`,
          onSome: (anchor) => `${import.meta.env.BASE_URL}${slug}#${anchor}`,
        }),
      )}
    >
      {children}
    </a>
  );
};
