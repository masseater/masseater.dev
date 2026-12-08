import type { ReactNode } from "react";

import { useRunSession } from "#/features/interview/model/session-hooks.ts";
import { useTypeAnywhere } from "#/shared/answer-question/index.ts";

import { ConversationColumn } from "./conversation-column.tsx";
import { NotesColumn } from "./notes-column.tsx";
import { SessionBar } from "./session-bar.tsx";
import { TranscriptColumn } from "./transcript-column.tsx";

export const SessionView = (): ReactNode => {
  useRunSession();
  useTypeAnywhere();
  return (
    <div className="flex h-dvh flex-col">
      <SessionBar />
      <main className="flex min-h-0 flex-1 border-t">
        <NotesColumn />
        <ConversationColumn />
        <TranscriptColumn />
      </main>
    </div>
  );
};
