import { clock } from "@r_masseater/quinvaro";
import { Array as Arr, Option, Order, Predicate, pipe } from "effect";

import { signed } from "#/format.ts";
import { baseRow, totalBars } from "#/project/index.ts";
import type { Block, Project, Release } from "#/project/index.ts";
import { barSeconds } from "#/song/index.ts";
import type { Library } from "#/song/index.ts";

/** @hime5 nembrook.releases.next */
const NEXT = 1;

const byExported = Order.mapInput(Order.String, (release: Release) => release.exported);
const newest = Order.flip(byExported);

export const newestFirst = (releases: readonly Release[]): readonly Release[] =>
  pipe(releases, Arr.sortBy(newest));

export const hasChecks = (release: Release): boolean => Predicate.isNotNullish(release.checks);

export const inspected = ({
  releases,
  selected,
}: Readonly<{ releases: readonly Release[]; selected: string }>): Option.Option<Release> =>
  pipe(
    releases,
    Arr.findFirst((release) => release.id === selected),
    Option.orElse(() => Arr.findFirst(releases, hasChecks)),
  );

const lineOf = (library: Library, block: Block): string => {
  const song = library.lookup(block.song);
  const title = pipe(
    song,
    Option.map((found) => found.title),
    Option.getOrElse(() => block.song),
  );
  const from = pipe(
    song,
    Option.map((found) => clock(barSeconds({ song: found, bar: block.srcBar }))),
    Option.getOrElse(() => ""),
  );
  return `${title} ${from} から ${block.bars} 小節（移調 ${signed(block.shift)}、小節 ${block.at + NEXT}）`;
};

export const requestText = ({
  project,
  blocks,
  library,
}: Readonly<{
  project: Pick<Project, "bpm" | "name">;
  blocks: readonly Block[];
  library: Library;
}>): string => {
  const lines = pipe(
    baseRow(blocks),
    Arr.map((block) => lineOf(library, block)),
    Arr.join("、"),
  );
  return `「${project.name}」のタイムラインを LUNA に組んで検査してほしい。${project.bpm} BPM、${totalBars(blocks)} 小節。レイヤー 1: ${lines}`;
};
