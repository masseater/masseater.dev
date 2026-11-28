import { Option } from "effect";
import type { ReactNode } from "react";

import { externalSectionUrl } from "#/shared/config/index.ts";
import type { Section } from "#/shared/config/index.ts";
import type { Direction } from "#/widgets/site-nav/model/direction.ts";

import { ExternalSectionLink } from "./external-section-link.tsx";
import { InternalSectionLink } from "./internal-section-link.tsx";

const anchor = ({
  direction,
  section,
}: Readonly<{ direction: Direction; section: Section }>): ReactNode => {
  const external = externalSectionUrl(section);
  if (Option.isSome(external)) {
    return <ExternalSectionLink direction={direction} href={external.value} section={section} />;
  }
  return <InternalSectionLink direction={direction} section={section} />;
};

export const SectionLink = (
  props: Readonly<{ direction: Direction; section: Section }>,
): ReactNode => <li>{anchor(props)}</li>;
