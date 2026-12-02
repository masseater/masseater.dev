import { Button } from "@masseater.dev/ui/button";
import type { ReactNode } from "react";

const LABEL = "Link styled as a button";

export const LinkButton = (): ReactNode => (
  <Button asChild>
    <a href="#link">{LABEL}</a>
  </Button>
);
