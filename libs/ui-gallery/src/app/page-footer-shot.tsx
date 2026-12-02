import { PageFooter } from "@masseater.dev/ui/page-footer";
import type { ReactNode } from "react";

import { FooterLinks } from "./footer-links.tsx";
import { Labeled } from "./labeled.tsx";
import { Shot } from "./shot.tsx";

const RULE = "Site name, what the site is";
const CREDIT = "Illustration by someone";

export const PageFooterShot = (): ReactNode => (
  <Shot width="w-180">
    <Labeled name='variant="rule"'>
      <PageFooter variant="rule">{RULE}</PageFooter>
    </Labeled>
    <Labeled name='variant="links"'>
      <FooterLinks />
    </Labeled>
    <Labeled name='variant="credit"'>
      <PageFooter variant="credit">{CREDIT}</PageFooter>
    </Labeled>
  </Shot>
);
