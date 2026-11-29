import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { PasskeyPanel } from "@masseater.dev/owner-auth/ui";

const PROPS = {
  kind: "register",
  title: "管理者の登録",
  label: "パスキーを登録",
  done: "登録しました",
  failed: "登録できませんでした",
} as const;

/** @stability experimental */
export const RegisterPage = <Msg>(html: Html.H<Msg>): View.Node<Msg> =>
  PasskeyPanel(html, { key: "register", props: PROPS });
