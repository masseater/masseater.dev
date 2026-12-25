import { expect, test } from "vite-plus/test";

import type { ManagedRepository } from "./github-repositories.ts";
import {
  ISSUE_LABELS,
  PUBLIC_ACTIONS_POLICY,
  settingsPropsOf,
} from "./github-repository-settings.ts";

/** @hime5 repositories.github-repository-settings.test.masseater-dev-id */
const MASSEATER_DEV_ID = 1_411_948_414;

/** @hime5 repositories.github-repository-settings.test.other-id */
const OTHER_ID = 2;

const repository = (id: number, name: string): ManagedRepository => ({
  id,
  name,
  private: false,
  archived: false,
  fork: false,
  owner: { login: "masseater" },
});

test("masseater.dev にだけ issues と 5 種の宣言ラベルを設定する", () => {
  const settings = settingsPropsOf(repository(MASSEATER_DEV_ID, "masseater.dev"));

  expect(settings.issues).toBe(true);
  expect(settings.labels).toStrictEqual([
    {
      name: "project",
      color: "7381f7",
      description: "まだ存在しない新しいアプリ・サービス・独立ツールをゼロから作る",
    },
    {
      name: "bug",
      color: "d73a4a",
      description: "落ちる・誤動作する・誤判定する・権限や情報が漏れる欠陥を正す",
    },
    {
      name: "feature",
      color: "0075ca",
      description: "既存のプロダクト・ツールに新しい画面・API・コマンド・設定項目を足す",
    },
    {
      name: "improve",
      color: "0e8a16",
      description: "機能は増やさず、速度・費用・精度・使い勝手など外から測れる品質を上げる",
    },
    {
      name: "refactor",
      color: "6e7781",
      description: "外から見える機能は変えず、重複統合・不要物撤去・移設・検査強制で内部を整える",
    },
  ]);
  expect(settings.labels).toStrictEqual(ISSUE_LABELS);
});

test("ISSUE_REPOSITORIES 以外のリポジトリは issues を無効にし、ラベル宣言を持たない", () => {
  const settings = settingsPropsOf(repository(OTHER_ID, "other"));

  expect(settings.issues).toBe(false);
  expect(settings.labels).toBeUndefined();
});

test("Actions の権限は公開リポジトリにだけ宣言する", () => {
  const published = repository(OTHER_ID, "other");

  expect(settingsPropsOf(published).actions).toStrictEqual(PUBLIC_ACTIONS_POLICY);
  expect(settingsPropsOf({ ...published, private: true }).actions).toBeUndefined();
});
