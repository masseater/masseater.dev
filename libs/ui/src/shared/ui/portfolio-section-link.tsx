import type { ReactNode } from "react";

import { nameTransition } from "#/shared/lib/name-transition.ts";
import { sectionUrl } from "#/shared/lib/portfolio.ts";

export const PortfolioSectionLink = ({
  category,
  title,
}: Readonly<{ category: string; title: string }>): ReactNode => (
  <li>
    <a className="stage-link px-2 py-3" href={sectionUrl(category)}>
      <span ref={nameTransition} data-vt={`category-${category}`}>
        {title}
      </span>
    </a>
  </li>
);
