import type { ReactNode } from "react";

import { InterviewPage } from "#/interview-page/index.ts";
import { usePhase } from "#/interview/index.ts";
import { ReportView } from "#/report/index.ts";

export const Screen = (): ReactNode => {
  const { status } = usePhase();
  if (status === "report") {
    return <ReportView />;
  }
  return <InterviewPage />;
};
