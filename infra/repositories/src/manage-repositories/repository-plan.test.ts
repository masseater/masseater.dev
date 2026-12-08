import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import type { ManagedRepository } from "./github-repositories.ts";
import { MERGE_POLICY, activeOf, protectedOf, targetsOf } from "./repository-plan.ts";
import type { Plan } from "./repository-plan.ts";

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

/** @hime5 repositories.repository-plan.test.plan */
const plan: Plan = {
  publishes: new Set([PUBLISHED]),
  archives: new Set([OLD]),
  profiles: { app: { description: "アプリ" } },
};

/** @hime5 repositories.repository-plan.test.managed */
const managed: readonly ManagedRepository[] = [
  repository(PUBLISHED, "app"),
  repository(HIDDEN, "notes"),
  repository(SITE, "site", { private: false }),
  repository(OLD, "old", { private: false }),
];

const propsOf = (name: string): unknown =>
  pipe(
    targetsOf(plan, managed),
    Arr.findFirst((target) => target.name === name),
  );

const namesOf = (items: readonly ManagedRepository[]): readonly string[] =>
  pipe(
    items,
    Arr.map((item) => item.name),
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

test("アーカイブするリポジトリは archived だけを変える", () => {
  expect(propsOf("old")).toMatchObject({ _tag: "Some", value: { props: { archived: true } } });
});

test("ルールセットは今 public のリポジトリにだけ当て、公開待ちの private には当てない", () => {
  expect(namesOf(protectedOf(plan, managed))).toStrictEqual(["site"]);
});

test("設定はアーカイブしないリポジトリにだけ当てる", () => {
  expect(namesOf(activeOf(plan, managed))).toStrictEqual(["app", "notes", "site"]);
});
