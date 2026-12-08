import type { ReactNode } from "react";

import { useAnswering } from "#/features/interview/model/session-hooks.ts";
import { AnswerBox } from "#/shared/answer-question/index.ts";

import { ConversationStage } from "./conversation-stage.tsx";
import { PanelTabs } from "./panel-tabs.tsx";

export const ConversationColumn = (): ReactNode => (
  <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 pb-4 lg:px-10">
    <ConversationStage />
    <PanelTabs />
    <AnswerBox answering={useAnswering()} />
  </div>
);
