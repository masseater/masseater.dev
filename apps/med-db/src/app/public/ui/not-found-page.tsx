import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { PageTitle } from "#/shared/ui/page-title.tsx";

const TITLE = "見つかりません";
const DESCRIPTION = "このページは登録されていないか、削除されました。";
const BACK = "トップへ戻る";

export const NotFoundPage = (): ReactNode => (
  <div className="flex flex-col gap-6">
    <PageTitle title={TITLE} description={DESCRIPTION} />
    <Link to="/" className="text-primary font-bold underline">
      {BACK}
    </Link>
  </div>
);
