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

const PUBLISHED = 1;
const HIDDEN = 2;
const SITE = 3;
const OLD = 4;

const plan: Plan = {
  publishes: new Set([PUBLISHED]),
  archives: new Set(["old"]),
  profiles: { app: { description: "アプリ" } },
  creates: ["fresh"],
};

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

test("まだ無いリポジトリだけを作る", () => {
  expect(propsOf("fresh")).toMatchObject({ _tag: "Some", value: { id: "Createfresh" } });
});

test("ルールセットは今 public のリポジトリにだけ当て、公開待ちの private には当てない", () => {
  expect(namesOf(protectedOf(plan, managed))).toStrictEqual(["site"]);
});

test("設定はアーカイブしないリポジトリにだけ当てる", () => {
  expect(namesOf(activeOf(plan, managed))).toStrictEqual(["app", "notes", "site"]);
});
