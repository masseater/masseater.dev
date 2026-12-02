import { Button } from "@masseater.dev/ui/button";
import { PageHeader } from "@masseater.dev/ui/page-header";
import type { ReactNode } from "react";

const TITLE = "Interview notes";
const COPY = "Copy";
const SAVE = "Save";

export const BarHeader = (): ReactNode => (
  <PageHeader layout="bar" title={TITLE}>
    <Button variant="outline" size="sm">
      {COPY}
    </Button>
    <Button size="sm">{SAVE}</Button>
  </PageHeader>
);
