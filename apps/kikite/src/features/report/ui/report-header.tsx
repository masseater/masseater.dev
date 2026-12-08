import { PageHeader } from "@r_masseater/masseater-utils/ui/page-header";
import type { ReactNode } from "react";

import { useTheme } from "#/shared/interview/index.ts";
import { SaveButton, SaveStatus } from "#/shared/save-session/index.ts";

import { CopyButton } from "./copy-button.tsx";
import { RestartButton } from "./restart-button.tsx";

export const ReportHeader = (): ReactNode => (
  <PageHeader layout="bar" title={useTheme()}>
    <SaveStatus />
    <CopyButton />
    <SaveButton />
    <RestartButton />
  </PageHeader>
);
