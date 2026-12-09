import { Flag } from "effect/cli";

/** @hime5 work-metrics.flags.default-days */
const DEFAULT_DAYS = 14;

/**
 * @hime5 work-metrics.flags.days-flag
 * @internal
 */
export const daysFlag = Flag.Int("days").pipe(Flag.withDefault(DEFAULT_DAYS));

/**
 * @hime5 work-metrics.flags.out-flag
 * @internal
 */
export const outFlag = Flag.String("out");

/** @hime5 work-metrics.flags.minimum-repositories */
const MINIMUM_REPOSITORIES = 1;

/**
 * @hime5 work-metrics.flags.repo-flag
 * @internal
 */
export const repoFlag = Flag.String("repo").pipe(Flag.atLeast(MINIMUM_REPOSITORIES));

/**
 * @hime5 work-metrics.flags.dir-flag
 * @internal
 */
export const dirFlag = Flag.String("dir");

/** @hime5 work-metrics.flags.minimum-directories */
const MINIMUM_DIRECTORIES = 1;

/**
 * @hime5 work-metrics.flags.dirs-flag
 * @internal
 */
export const dirsFlag = Flag.String("dir").pipe(Flag.atLeast(MINIMUM_DIRECTORIES));

/** @hime5 work-metrics.flags.default-top */
const DEFAULT_TOP = 20;

/**
 * @hime5 work-metrics.flags.top-flag
 * @internal
 */
export const topFlag = Flag.Int("top").pipe(Flag.withDefault(DEFAULT_TOP));
