import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const TITLE = "ページが見つからない";
const BACK = "曲の一覧へ戻る";

export const NotFoundPage = (): ReactNode => (
  <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-16">
    <h1 className="font-display text-2xl">{TITLE}</h1>
    <Link className="text-foreground/70 hover:text-foreground underline underline-offset-4" to="/">
      {BACK}
    </Link>
  </main>
);
