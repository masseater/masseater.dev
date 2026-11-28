import { Link } from "@tanstack/react-router";
import { pipe, Record } from "effect";
import type { ReactNode } from "react";

import { sectionMeta } from "#/shared/config/index.ts";
import type { Section } from "#/shared/config/index.ts";
import type { Direction } from "#/widgets/site-nav/model/direction.ts";

import { LINK_CLASS } from "./link-class.ts";
import { NavLabel } from "./nav-label.tsx";

const ACTIVE_PROPS = { className: "text-foreground" } as const;

const PARAMS = pipe(
  sectionMeta,
  Record.map((_meta, category) => ({ category })),
);

export const InternalSectionLink = ({
  direction,
  section,
}: Readonly<{ direction: Direction; section: Section }>): ReactNode => (
  <Link
    activeProps={ACTIVE_PROPS}
    className={`stage-link ${LINK_CLASS[direction]}`}
    params={PARAMS[section]}
    to="/$category"
  >
    {({ isActive }) => <NavLabel active={isActive} section={section} />}
  </Link>
);
