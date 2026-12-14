import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { FlaskConical, Tag } from "lucide";

import { notesOf, taskTitle, tasks } from "#/benchmark/index.ts";
import { AppRoute, messages } from "#/config/index.ts";
import { PageShell } from "#/page-shell/index.ts";
import type { PageControls } from "#/page-shell/index.ts";
import { MethodLink, NoteList, Section } from "#/ui/index.ts";
import type { Note } from "#/ui/index.ts";

import { EnglishSection } from "./english-section.ts";
import { IndexSection } from "./index-section.ts";

const notes = (): readonly Note[] => [
  { icon: Tag, text: messages.text("goldNote") },
  { icon: FlaskConical, text: messages.text("studyNote") },
];

const taskLinks = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "section"> =>
  Section({
    html,
    id: "tasks",
    title: messages.text("tasks"),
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
              .children(taskTitle(info)),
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
      html.h1.class("text-2xl font-bold").children(messages.text("siteTitle")),
      NoteList({ html, notes: notes() }),
      MethodLink(html),
    ],
    children: [
      taskLinks(html),
      IndexSection({ html, controls }),
      EnglishSection({ html, controls }),
    ],
  });
