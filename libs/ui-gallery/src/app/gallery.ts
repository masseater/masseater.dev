import type { ComponentType } from "react";

import { BadgeShot } from "./badge-shot.tsx";
import { ButtonShot } from "./button-shot.tsx";
import { HeadingShot } from "./heading-shot.tsx";
import { InputShot } from "./input-shot.tsx";
import { PageFooterShot } from "./page-footer-shot.tsx";
import { PageHeaderShot } from "./page-header-shot.tsx";
import { TableShot } from "./table-shot.tsx";

export const SHOTS: Readonly<Record<string, ComponentType>> = {
  button: ButtonShot,
  badge: BadgeShot,
  heading: HeadingShot,
  "page-header": PageHeaderShot,
  "page-footer": PageFooterShot,
  table: TableShot,
  input: InputShot,
};
