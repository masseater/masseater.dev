import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import type { ManagedRepository } from "./github-repositories.ts";
import { MERGE_POLICY, isProtected, isServedByPages, targetsOf } from "./repository-plan.ts";
import type { Plan, Target } from "./repository-plan.ts";

const repository = (
  id: number,
  name: string,
  overrides: Partial<ManagedRepository> = {},
): ManagedRepository => ({
  id,
  name,
  private: true,
  archived: false,
  fork: false,
  owner: { login: "masseater" },
  ...overrides,
});

/** @hime5 repositories.repository-plan.test.published */
const PUBLISHED = 1;

/** @hime5 repositories.repository-plan.test.hidden */
const HIDDEN = 2;

/** @hime5 repositories.repository-plan.test.site */
const SITE = 3;

/** @hime5 repositories.repository-plan.test.old */
const OLD = 4;

/** @hime5 repositories.repository-plan.test.moved */
const MOVED = 5;

/** @hime5 repositories.repository-plan.test.plan */
const plan: Plan = {
  publishes: new Set([PUBLISHED]),
  archives: new Set([OLD]),
  renames: new Map([[MOVED, "home"]]),
  wikis: new Set([SITE]),
  profiles: { app: { description: "アプリ" }, home: { description: "移した先" } },
};

/** @hime5 repositories.repository-plan.test.managed */
const managed: readonly ManagedRepository[] = [
  repository(PUBLISHED, "app"),
  repository(HIDDEN, "notes"),
  repository(SITE, "site", { private: false }),
  repository(OLD, "old", { private: false }),
  repository(MOVED, "away", { private: false }),
];

const propsOf = (name: string): unknown =>
  pipe(
    targetsOf(plan, managed),
    Arr.findFirst((target) => target.name === name),
  );

const namesOf = (keep: (target: Target) => boolean): readonly string[] =>
  pipe(
    targetsOf(plan, managed),
    Arr.filter(keep),
    Arr.map((target) => target.name),
  );

test("PUBLISHES に入れた private のリポジトリは public にして説明を付ける", () => {
  expect(propsOf("app")).toMatchObject({
    _tag: "Some",
    value: { props: { visibility: "public", allowAutoMerge: true, description: "アプリ" } },
  });
});

test("PUBLISHES に無い private のリポジトリは private のまま触らない", () => {
  expect(propsOf("notes")).toMatchObject({ _tag: "Some", value: { props: MERGE_POLICY } });
});

test("Wiki は WIKIS に入れた公開リポジトリだけで有効にする", () => {
  expect(propsOf("site")).toMatchObject({ _tag: "Some", value: { props: { hasWiki: true } } });
  expect(propsOf("app")).toMatchObject({ _tag: "Some", value: { props: { hasWiki: false } } });
});

test("アーカイブするリポジトリは archived だけを変える", () => {
  expect(propsOf("old")).toMatchObject({ _tag: "Some", value: { props: { archived: true } } });
});

test("PUBLISHES に入れた private のリポジトリは、公開する回から public として設定とルールセットを当てる", () => {
  expect(namesOf(isProtected)).toStrictEqual(["app", "site", "home"]);
});

test("設定はアーカイブしないリポジトリにだけ当てる", () => {
  expect(namesOf((target) => !target.archiving)).toStrictEqual(["app", "notes", "site", "home"]);
});

test("RENAMES に入れたリポジトリは同じ ID のまま新しい名前に付け替え、新しい名前の説明を当て、今の名前も残す", () => {
  expect(propsOf("home")).toMatchObject({
    _tag: "Some",
    value: {
      id: "Repository5",
      repository: { id: MOVED, name: "home" },
      listed: { id: MOVED, name: "away" },
      props: { description: "移した先" },
    },
  });
  expect(propsOf("away")).toMatchObject({ _tag: "None" });
});

const isGameServed = (homepage: string): boolean =>
  isServedByPages({ name: "game", props: { ...MERGE_POLICY, homepage } });

test("homepage が自分の github.io にあるリポジトリだけを GitHub Pages で配る", () => {
  expect(isGameServed("https://masseater.github.io/game/")).toBe(true);
  expect(isGameServed("https://masseater.github.io/other/")).toBe(false);
  expect(isGameServed("https://masseater.dev/game/")).toBe(false);
  expect(isServedByPages({ name: "game", props: MERGE_POLICY })).toBe(false);
});
