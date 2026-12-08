import { publicBucketOf } from "@masseater.dev/exposure-protocol/public-bucket";
import { Array as Arr, Boolean as Bool, Option, Order, String as Str, pipe } from "effect";

import { R2_BINDING, finding, fingerprint, isCovered, storageKey } from "#/exposure/index.ts";
import type {
  Bucket,
  Finding,
  Inventory,
  ProbeResult,
  Scene,
  WorkerScript,
} from "#/exposure/index.ts";

import { accessFindings } from "./access-findings.ts";
import { fromProbe } from "./probe-findings.ts";
import { workerFindings } from "./worker-findings.ts";

/** @hime5 exposure-check.findings.proxiable-types */
const PROXIABLE_TYPES: readonly string[] = ["A", "AAAA", "CNAME"];

/** @hime5 exposure-check.findings.tunnel-suffix */
const TUNNEL_SUFFIX = ".cfargotunnel.com";

/** @hime5 exposure-check.findings.r2-dev */
const R2_DEV = "r2.dev";

const declaredBy = (script: WorkerScript): readonly string[] =>
  pipe(
    script.tags,
    Arr.flatMap((tag) => Option.toArray(publicBucketOf(tag))),
    Arr.filter((name) => Arr.contains(script.storage, storageKey(R2_BINDING)(name))),
  );

const declaredPublic = (inventory: Inventory): readonly string[] =>
  pipe(inventory.scripts, Arr.flatMap(declaredBy), Arr.dedupe);

const uncoveredDomains =
  (inventory: Inventory) =>
  (bucket: Bucket): readonly string[] =>
    pipe(
      bucket.customDomains,
      Arr.filter((domain) => !isCovered(inventory)(domain)),
    );

const exposedUrls =
  ({ inventory }: Scene) =>
  (bucket: Bucket): readonly string[] => [
    ...Bool.match(bucket.devUrl, { onFalse: (): readonly string[] => [], onTrue: () => [R2_DEV] }),
    ...Bool.match(Arr.contains(declaredPublic(inventory), bucket.name), {
      onFalse: () => uncoveredDomains(inventory)(bucket),
      onTrue: (): readonly string[] => [],
    }),
  ];

const publicBuckets = (scene: Scene): readonly Finding[] =>
  pipe(
    scene.inventory.buckets,
    Arr.flatMap((bucket) =>
      pipe(
        Arr.match(exposedUrls(scene)(bucket), {
          onEmpty: (): readonly string[] => [],
          onNonEmpty: (urls) => [Arr.join(urls, "・")],
        }),
        Arr.map((urls) =>
          finding({
            kind: "public-bucket",
            subject: bucket.name,
            detail: `R2 のバケット ${bucket.name} が ${urls} で Access を通らずに読める`,
          }),
        ),
      ),
    ),
  );

const dnsOnly = ({ inventory, surface }: Scene): readonly Finding[] =>
  pipe(
    inventory.records,
    Arr.filter(
      (record) =>
        Arr.contains(surface.hosts, record.name) &&
        Arr.contains(PROXIABLE_TYPES, record.type) &&
        !record.proxied,
    ),
    Arr.map((record) =>
      finding({
        kind: "dns-only",
        subject: record.name,
        detail: `${record.name} の DNS がプロキシを通らず、Access を飛ばして ${record.content} に届く`,
      }),
    ),
  );

const tunnels = ({ inventory }: Scene): readonly Finding[] =>
  pipe(
    inventory.records,
    Arr.filter(
      (record) => Str.endsWith(TUNNEL_SUFFIX)(record.content) && !isCovered(inventory)(record.name),
    ),
    Arr.map((record) =>
      finding({
        kind: "tunnel",
        subject: record.name,
        detail: `トンネルの ${record.name} を守る Access のアプリが無い`,
      }),
    ),
  );

const pagesFindings = ({ inventory, surface }: Scene): readonly Finding[] =>
  pipe(
    inventory.pages,
    Arr.filter((project) =>
      pipe(
        project.domains,
        Arr.some((domain) => Arr.contains(surface.hosts, domain)),
      ),
    ),
    Arr.map((project) =>
      finding({
        kind: "pages",
        subject: project.name,
        detail: `Pages の ${project.name} が ${project.name}.pages.dev で Access を通らずに開ける`,
      }),
    ),
  );

const publicRepositories = ({ inventory, surface }: Scene): readonly Finding[] =>
  pipe(
    inventory.repositories,
    Arr.filter(
      (repository) => Arr.contains(surface.repositories, repository.id) && !repository.private,
    ),
    Arr.map((repository) =>
      finding({
        kind: "repository-public",
        subject: repository.id,
        detail: `private だったリポジトリ ${repository.name} が public になっている`,
      }),
    ),
  );

/** @hime5 exposure-check.findings.detectors */
const DETECTORS: readonly ((scene: Scene) => readonly Finding[])[] = [
  accessFindings,
  workerFindings,
  publicBuckets,
  dnsOnly,
  tunnels,
  pagesFindings,
  publicRepositories,
];

export const findExposures = (
  scene: Scene & Readonly<{ probes: readonly ProbeResult[] }>,
): readonly Finding[] =>
  pipe(
    [
      ...pipe(scene.probes, Arr.flatMap(fromProbe)),
      ...pipe(
        DETECTORS,
        Arr.flatMap((detect) => detect(scene)),
      ),
    ],
    Arr.dedupeWith((left, right) => fingerprint(left) === fingerprint(right)),
    Arr.sortWith(fingerprint, Order.String),
  );
