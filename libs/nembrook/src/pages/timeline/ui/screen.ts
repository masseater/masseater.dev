import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";

import { listedSongs } from "#/entities/song/index.ts";
import type { TimelineMessage } from "#/pages/timeline/model/messages.ts";

import { boardOf } from "./board.ts";
import type { Sheet } from "./board.ts";
import { Grid } from "./grid.ts";
import { Panel } from "./panel.ts";
import { Preparation } from "./prepare-mount.ts";
import { Toolbar } from "./toolbar.ts";

/** @stability experimental */
export const TimelineScreen = (sheet: Sheet): HtmlElement<TimelineMessage, "main"> => {
  const { html, library, project } = sheet;
  const board = boardOf(sheet);
  const songs = listedSongs({ library, keys: project.songs ?? [] });
  return html.main(
    html.h1.class("sr").children("タイムライン"),
    Toolbar({ html, model: sheet.model, playback: sheet.playback, songs }),
    Grid(board),
    Option.toArray(Panel(board)),
    Option.toArray(Preparation(sheet)),
  );
};
