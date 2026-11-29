import type { ReactNode } from "react";

import { Card, CardHeader } from "#/shared/ui/index.ts";

const TITLE = "実行される指示";

const NOTE = "モデルに渡る文そのまま";

export const PromptCard = ({ prompt }: Readonly<{ prompt: string }>): ReactNode => (
  <Card>
    <CardHeader meta={NOTE} title={TITLE} />
    <pre className="font-mono text-sm break-words whitespace-pre-wrap">{prompt}</pre>
  </Card>
);
