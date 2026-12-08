import type { ReactNode } from "react";

import { InterviewPage } from "#/features/interview/index.ts";
import { ReportView } from "#/features/report/index.ts";
import { usePhase } from "#/shared/interview/index.ts";

export const Screen = (): ReactNode => {
  const { status } = usePhase();
  if (status === "report") {
    return <ReportView />;
  }
  return <InterviewPage />;
};
