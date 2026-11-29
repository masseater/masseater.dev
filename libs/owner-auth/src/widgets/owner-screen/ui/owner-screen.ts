import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { NOT_FOUND, NotFoundHeading } from "@masseater.dev/effect-ui";
import { Match, Option } from "effect";

import { ConsentPage } from "#/features/answer-consent/index.ts";
import type { ConsentPageOptions } from "#/features/answer-consent/index.ts";
import { PasskeyPanel } from "#/features/sign-in-passkey/index.ts";

/** @stability experimental */
export type OwnerScreenRoute =
  | Readonly<{ _tag: "SignIn" }>
  | Readonly<{ _tag: "Register" }>
  | Readonly<{ _tag: "Consent"; search: ConsentPageOptions["search"] }>
  | Readonly<{ _tag: "NotFound" }>;

/** @stability experimental */
export type OwnerScreenOptions = Readonly<{
  signInTitle: string;
  registerTitle: string;
  scope: string;
}>;

const signIn = (title: string) =>
  ({
    kind: "sign-in",
    title,
    label: "パスキーでログイン",
    done: "ログインしました",
    failed: "ログインできませんでした",
  }) as const;

const register = (title: string) =>
  ({
    kind: "register",
    title,
    label: "パスキーを登録",
    done: "登録しました",
    failed: "登録できませんでした",
  }) as const;

/** @stability experimental */
export const OwnerScreen = <Msg>(
  html: Html.H<Msg>,
  route: OwnerScreenRoute,
  { signInTitle, registerTitle, scope }: OwnerScreenOptions,
): View.Children<Msg, never> =>
  Match.valueTags(route, {
    SignIn: () => [PasskeyPanel(html, { key: "sign-in", props: signIn(signInTitle) })],
    Register: () => [PasskeyPanel(html, { key: "register", props: register(registerTitle) })],
    Consent: ({ search }) => ConsentPage(html, { scope, search }),
    NotFound: () => [NotFoundHeading(html)],
  });

/** @stability experimental */
export const ownerScreenTitle = (route: OwnerScreenRoute): Option.Option<string> =>
  Match.valueTags(route, {
    SignIn: () => Option.none(),
    Register: () => Option.none(),
    Consent: () => Option.none(),
    NotFound: () => Option.some(NOT_FOUND),
  });
