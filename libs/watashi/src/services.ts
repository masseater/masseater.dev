import type { FileSystem, Path } from "effect";
import type { HttpClient } from "effect/http";
import type { ChildProcessSpawner } from "effect/process";

/**
 * @hime5 watashi.services.http-services
 * @internal
 */
export type HttpServices = HttpClient.HttpClient | FileSystem.FileSystem | Path.Path;

/**
 * @hime5 watashi.services.services
 * @internal
 */
export type Services = HttpServices | ChildProcessSpawner.ChildProcessSpawner;
