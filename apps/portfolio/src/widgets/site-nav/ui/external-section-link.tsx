import type { ReactNode } from "react";

import type { Section } from "#/shared/config/index.ts";
import type { Direction } from "#/widgets/site-nav/model/direction.ts";

import { LINK_CLASS } from "./link-class.ts";
import { NavLabel } from "./nav-label.tsx";

export const ExternalSectionLink = ({
  direction,
  href,
  section,
}: Readonly<{ direction: Direction; href: string; section: Section }>): ReactNode => (
  <a className={`stage-link ${LINK_CLASS[direction]}`} href={href}>
    <NavLabel active={false} section={section} />
  </a>
);
