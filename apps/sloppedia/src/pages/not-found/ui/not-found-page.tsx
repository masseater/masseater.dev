import { WikiLayout } from "@masseater.dev/sloppedia";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { wiki } from "#/shared/wiki/index.ts";

const TITLE = "ページが見つからない";
const MESSAGE = "URL が間違っているか、記事が移動した可能性がある。";
const BACK = "メインページへ戻る";

export const NotFoundPage = (): ReactNode => (
  <WikiLayout config={wiki}>
    <h1 className="font-serif text-2xl">{TITLE}</h1>
    <p className="my-4">{MESSAGE}</p>
    <Link className="text-wiki-link hover:underline" to="/">
      {BACK}
    </Link>
  </WikiLayout>
);
