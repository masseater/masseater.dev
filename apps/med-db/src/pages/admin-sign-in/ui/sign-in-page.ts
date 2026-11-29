import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { PasskeyPanel } from "@masseater.dev/owner-auth/ui";

const PROPS = {
  kind: "sign-in",
  title: "管理者ログイン",
  label: "パスキーでログイン",
  done: "ログインしました",
  failed: "ログインできませんでした",
} as const;

/** @stability experimental */
export const SignInPage = <Msg>(html: Html.H<Msg>): View.Node<Msg> =>
  PasskeyPanel(html, { key: "sign-in", props: PROPS });
