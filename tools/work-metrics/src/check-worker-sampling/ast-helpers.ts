import type { Effect } from "effect";
import { Array as Arr, Option, String as Str, pipe } from "effect";
import { Visitor } from "vite-plus";
import type { parse } from "vite-plus";

export type CallExprNode = typeof Visitor extends new (
  arg: infer Handlers,
  ...rest: readonly never[]
) => unknown
  ? NonNullable<Handlers> extends {
      readonly CallExpression?: (arg: infer Node, ...rest: readonly never[]) => unknown;
    }
    ? Node
    : never
  : never;

export type ClassDeclNode = typeof Visitor extends new (
  arg: infer Handlers,
  ...rest: readonly never[]
) => unknown
  ? NonNullable<Handlers> extends {
      readonly ClassDeclaration?: (arg: infer Node, ...rest: readonly never[]) => unknown;
    }
    ? Node
    : never
  : never;

export type ObjExprNode = typeof Visitor extends new (
  arg: infer Handlers,
  ...rest: readonly never[]
) => unknown
  ? NonNullable<Handlers> extends {
      readonly ObjectExpression?: (arg: infer Node, ...rest: readonly never[]) => unknown;
    }
    ? Node
    : never
  : never;

export type ObjPropNode = typeof Visitor extends new (
  arg: infer Handlers,
  ...rest: readonly never[]
) => unknown
  ? NonNullable<Handlers> extends {
      readonly Property?: (arg: infer Node, ...rest: readonly never[]) => unknown;
    }
    ? Node
    : never
  : never;

export type ExprNode = ObjPropNode["value"];

export type ProgramNode = Awaited<ReturnType<typeof parse>>["program"];

/** @hime5 work-metrics.ast-helpers.read-source-file */
export type ReadSourceFile = (filePath: string) => Effect.Effect<Option.Option<string>>;

/** @hime5 work-metrics.ast-helpers.root-depth */
const ROOT_DEPTH = 1;

/** @hime5 work-metrics.ast-helpers.file-segments */
const FILE_SEGMENTS = 1;

/** @hime5 work-metrics.ast-helpers.no-elements */
const NO_ELEMENTS = 0;

export const normalizePosixPath = (rawPath: string): string => {
  const parts = Str.split("/")(Str.replaceAll("\\", "/")(rawPath));
  const stack: string[] = [];
  for (const part of parts) {
    if (part === "..") {
      stack.pop();
    } else if (part !== "" && part !== ".") {
      stack.push(part);
    }
  }
  const joined = Arr.join(stack, "/");
  if (Str.startsWith("/")(rawPath)) {
    return `/${joined}`;
  }
  return joined;
};

export const dirnamePosix = (filePath: string): string => {
  const parts = Str.split("/")(normalizePosixPath(filePath));
  if (parts.length <= ROOT_DEPTH) {
    return ".";
  }
  return Arr.join(Arr.dropRight(parts, FILE_SEGMENTS), "/");
};

export const basenamePosix = (filePath: string): string => {
  const normalized = normalizePosixPath(filePath);
  const last = Arr.last(Str.split("/")(normalized));
  return Option.getOrElse(last, () => "");
};

export const resolveRelativePosix = (fromFile: string, specifier: string): string =>
  normalizePosixPath(`${dirnamePosix(fromFile)}/${specifier}`);

const propertyNameOf = (prop: ObjPropNode): Option.Option<string> => {
  if (prop.key.type === "Identifier") {
    return Option.some(prop.key.name);
  }
  if (prop.key.type === "Literal" && typeof prop.key.value === "string") {
    return Option.some(prop.key.value);
  }
  return Option.none();
};

export const findObjectProperty = (obj: ObjExprNode, name: string): Option.Option<ExprNode> => {
  for (const prop of obj.properties) {
    if (prop.type === "Property" && Option.getOrElse(propertyNameOf(prop), () => "") === name) {
      return Option.some(prop.value);
    }
  }
  return Option.none();
};

export const resolveExpression = (
  expr: Option.Option<ExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<ExprNode> => {
  if (Option.isNone(expr)) {
    return Option.none();
  }
  const node = expr.value;
  if (node.type === "Identifier") {
    const bound = Option.fromNullishOr(bindings.get(node.name));
    return bound.pipe(Option.orElse(() => Option.some(node)));
  }
  if (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression") {
    return resolveExpression(Option.some(node.expression), bindings);
  }
  return expr;
};

export const resolveNumber = (
  expr: Option.Option<ExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<number> =>
  pipe(
    resolveExpression(expr, bindings),
    Option.flatMap((node) => {
      if (node.type === "Literal" && typeof node.value === "number") {
        return Option.some(node.value);
      }
      return Option.none();
    }),
  );

export const resolveBoolean = (
  expr: Option.Option<ExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<boolean> =>
  pipe(
    resolveExpression(expr, bindings),
    Option.flatMap((node) => {
      if (node.type === "Literal" && typeof node.value === "boolean") {
        return Option.some(node.value);
      }
      return Option.none();
    }),
  );

export const resolveString = (
  expr: Option.Option<ExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<string> =>
  pipe(
    resolveExpression(expr, bindings),
    Option.flatMap((node) => {
      if (node.type === "Literal" && typeof node.value === "string") {
        return Option.some(node.value);
      }
      return Option.none();
    }),
  );

export const resolveObject = (
  expr: Option.Option<ExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<ObjExprNode> =>
  pipe(
    resolveExpression(expr, bindings),
    Option.flatMap((node) => {
      if (node.type === "ObjectExpression") {
        return Option.some(node);
      }
      return Option.none();
    }),
  );

export const collectTopLevelBindings = (program: ProgramNode): ReadonlyMap<string, ExprNode> => {
  const bindings = new Map<string, ExprNode>();
  new Visitor({
    VariableDeclarator(node): void {
      const init = Option.fromNullishOr(node.init);
      if (node.id.type === "Identifier" && Option.isSome(init)) {
        bindings.set(node.id.name, init.value);
      }
    },
  }).visit(program);
  return bindings;
};

export const isNonEmptyArrayOrRef = (
  expr: Option.Option<ExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): boolean =>
  Option.exists(resolveExpression(expr, bindings), (node) => {
    if (node.type === "ArrayExpression") {
      return node.elements.length > NO_ELEMENTS;
    }
    if (node.type === "Literal" && Option.isNone(Option.fromNullishOr(node.value))) {
      return false;
    }
    return true;
  });
