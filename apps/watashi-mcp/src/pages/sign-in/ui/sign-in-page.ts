import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { PasskeyPanel } from "@masseater.dev/owner-auth/ui";

import { SITE_NAME } from "#/shared/config/index.ts";

const PROPS = {
  kind: "sign-in",
  title: SITE_NAME,
  label: "パスキーでログイン",
  done: "ログインしました",
  failed: "ログインできませんでした",
} as const;

/** @stability experimental */
export const SignInPage = <Msg>(html: Html.H<Msg>): View.Node<Msg> =>
  PasskeyPanel(html, { key: "sign-in", props: PROPS });
