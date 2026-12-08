import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { FlaskConical, Tag } from "lucide";

import { notesOf, tasks } from "#/shared/benchmark/index.ts";
import { AppRoute, SITE_TITLE } from "#/shared/config/index.ts";
import { PageShell } from "#/shared/page-shell/index.ts";
import type { PageControls } from "#/shared/page-shell/index.ts";
import { MethodLink, NoteList, Section } from "#/shared/ui/index.ts";
import type { Note } from "#/shared/ui/index.ts";

import { EnglishSection } from "./english-section.ts";
import { IndexSection } from "./index-section.ts";

/** @hime5 decision-bench.leaderboard-page.notes */
const NOTES: readonly Note[] = [
  { icon: Tag, text: "正解ラベルは Claude Opus 5.5 が付けたもの（JNLI は人のラベル）" },
  { icon: FlaskConical, text: "勉強目的の実験" },
];

const taskLinks = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "section"> =>
  Section({
    html,
    id: "tasks",
    title: "タスク",
    children: pipe(
      tasks,
      Arr.map((info) =>
        html.article
          .key(info.task)
          .class("flex flex-col gap-2")
          .children(
            RouteLink({
              html,
              routes: AppRoute,
              route: AppRoute.Task({ params: { task: info.task } }),
            })
              .class("text-primary font-medium underline")
              .children(info.label),
            NoteList({ html, notes: notesOf(info) }),
          ),
      ),
    ),
  });

/** @stability experimental */
export const LeaderboardPage = <Msg>({
  html,
  controls,
}: Readonly<{ html: Html.H<Msg>; controls: PageControls<Msg> }>): HtmlElement<Msg, "main"> =>
  PageShell({
    html,
    controls,
    header: [
      html.h1.class("text-2xl font-bold").children(SITE_TITLE),
      NoteList({ html, notes: NOTES }),
      MethodLink(html),
    ],
    children: [
      taskLinks(html),
      IndexSection({ html, controls }),
      EnglishSection({ html, controls }),
    ],
  });
