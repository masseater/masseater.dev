import { Effect, Option, String as Str } from "effect";
import { Visitor, parse } from "vite-plus";

import { normalizePosixPath, resolveRelativePosix } from "./ast-helpers.ts";
import type { ClassDeclNode, ProgramNode, ReadSourceFile } from "./ast-helpers.ts";

const isWorkerEntrypointSuperClass = (decl: ClassDeclNode): boolean =>
  Option.match(Option.fromNullishOr(decl.superClass), {
    onNone: () => false,
    onSome: (superClass) => {
      if (superClass.type === "Identifier") {
        return superClass.name === "WorkerEntrypoint";
      }
      if (superClass.type === "MemberExpression" && superClass.property.type === "Identifier") {
        return superClass.property.name === "WorkerEntrypoint";
      }
      return false;
    },
  });

const inspectEntrypointModule = (
  program: ProgramNode,
): Readonly<{ foundEntrypoint: boolean; reexportSpecifiers: readonly string[] }> => {
  const state = { foundEntrypoint: false };
  const reexportSpecifiers: string[] = [];
  new Visitor({
    ExportNamedDeclaration(node): void {
      const decl = Option.fromNullishOr(node.declaration);
      if (
        Option.isSome(decl) &&
        decl.value.type === "ClassDeclaration" &&
        isWorkerEntrypointSuperClass(decl.value)
      ) {
        state.foundEntrypoint = true;
      }
      const src = Option.fromNullishOr(node.source);
      if (Option.isSome(src) && Str.startsWith(".")(src.value.value)) {
        reexportSpecifiers.push(src.value.value);
      }
    },
    ExportDefaultDeclaration(node): void {
      if (
        node.declaration.type === "ClassDeclaration" &&
        isWorkerEntrypointSuperClass(node.declaration)
      ) {
        state.foundEntrypoint = true;
      }
    },
    ExportAllDeclaration(node): void {
      if (Str.startsWith(".")(node.source.value)) {
        reexportSpecifiers.push(node.source.value);
      }
    },
  }).visit(program);
  return { foundEntrypoint: state.foundEntrypoint, reexportSpecifiers };
};

const readModuleInspection = Effect.fn("samplingGuard.inspectEntrypoint")(
  function* readModuleInspection(normalized: string, readSource: ReadSourceFile) {
    const source = yield* readSource(normalized);
    if (Option.isNone(source)) {
      return Option.none<ReturnType<typeof inspectEntrypointModule>>();
    }
    const parsed = yield* Effect.promise(() => parse(normalized, source.value));
    return Option.some(inspectEntrypointModule(parsed.program));
  },
);

const scanReexports = (
  normalized: string,
  specifiers: readonly string[],
  scan: (target: string) => Effect.Effect<boolean>,
): Effect.Effect<boolean> =>
  Effect.gen(function* scanAll() {
    for (const specifier of specifiers) {
      if (yield* scan(resolveRelativePosix(normalized, specifier))) {
        return true;
      }
    }
    return false;
  });

const scanEntrypoint = (
  entryFilePath: string,
  readSource: ReadSourceFile,
  visited: ReadonlySet<string>,
): Effect.Effect<boolean> =>
  Effect.gen(function* checkEntrypoint() {
    const normalized = normalizePosixPath(entryFilePath);
    if (visited.has(normalized)) {
      return false;
    }
    const inspected = yield* readModuleInspection(normalized, readSource);
    if (Option.isNone(inspected)) {
      return false;
    }
    if (inspected.value.foundEntrypoint) {
      return true;
    }
    const nextVisited = new Set([...visited, normalized]);
    return yield* scanReexports(normalized, inspected.value.reexportSpecifiers, (target) =>
      scanEntrypoint(target, readSource, nextVisited),
    );
  });

export const exportsWorkerEntrypoint = (
  entryFilePath: string,
  readSource: ReadSourceFile,
): Effect.Effect<boolean> => scanEntrypoint(entryFilePath, readSource, new Set());
