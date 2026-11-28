import { ConsentForm } from "@masseater.dev/owner-auth/ui";
import type { ComponentProps, ReactNode } from "react";

const SCOPE = "曲・動画・担当者の登録と編集を許可します";

export const ConsentPage = ({
  search,
}: Readonly<{ search: ComponentProps<typeof ConsentForm>["search"] }>): ReactNode => (
  <ConsentForm scope={SCOPE} search={search} />
);
