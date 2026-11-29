import type { ReactNode } from "react";

import { facilities, lead, units } from "#/pages/home/model/base.ts";

import { LinkList } from "./link-list.tsx";

const LABELS = { nav: "サイトの行き先", sections: "セクション", projects: "作ったもの" } as const;

const HIDDEN_BY_SCENE =
  "peer-data-[scene=drawn]:sr-only peer-data-[scene=drawn]:focus-within:not-sr-only peer-data-[scene=drawn]:focus-within:absolute";

export const BaseLinks = (): ReactNode => (
  <nav
    aria-label={LABELS.nav}
    className={`bg-background/90 absolute inset-0 z-10 flex flex-col gap-6 overflow-y-auto p-6 ${HIDDEN_BY_SCENE}`}
  >
    <h1 className="text-2xl font-bold">{lead.name}</h1>
    <p>{lead.description}</p>
    <LinkList destinations={facilities} label={LABELS.sections} />
    <LinkList destinations={units} label={LABELS.projects} />
  </nav>
);
