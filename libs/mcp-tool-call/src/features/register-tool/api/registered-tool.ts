import type {
  McpServer,
  RegisteredTool,
  StandardSchemaWithJSON,
  ToolAnnotations,
  ToolCallback,
} from "@modelcontextprotocol/server";
import { Array as Arr, Function as Fn, Option, pipe } from "effect";

const ARITY = 3;

const registrations = new WeakMap<McpServer, RegisteredTool[]>();

export type ToolSpec<Input extends StandardSchemaWithJSON> = Readonly<{
  name: string;
  description: string;
  inputSchema: Input;
  outputSchema?: StandardSchemaWithJSON;
  annotations: ToolAnnotations;
}>;

export const registeredTool: {
  <Input extends StandardSchemaWithJSON>(
    spec: ToolSpec<Input>,
    handle: ToolCallback<Input>,
  ): (server: McpServer) => McpServer;
  <Input extends StandardSchemaWithJSON>(
    server: McpServer,
    spec: ToolSpec<Input>,
    handle: ToolCallback<Input>,
  ): McpServer;
} = Fn.dual(
  ARITY,
  <Input extends StandardSchemaWithJSON>(
    server: McpServer,
    { name, description, inputSchema, outputSchema, annotations }: ToolSpec<Input>,
    handle: ToolCallback<Input>,
  ): McpServer => {
    const tool = server.registerTool(
      name,
      {
        description,
        inputSchema,
        annotations,
        ...Option.match(Option.fromNullishOr(outputSchema), {
          onNone: () => ({}),
          onSome: (schema) => ({ outputSchema: schema }),
        }),
      },
      handle,
    );
    registrations.getOrInsertComputed(server, () => []).push(tool);
    return server;
  },
);

const isReadOnly = (tool: RegisteredTool): boolean =>
  pipe(
    Option.fromNullishOr(tool.annotations),
    Option.flatMap((annotations) => Option.fromNullishOr(annotations.readOnlyHint)),
    Option.contains(true),
  );

export const readOnlyTools = (server: McpServer): McpServer => {
  const writers = pipe(
    Option.fromNullishOr(registrations.get(server)),
    Option.getOrElse((): readonly RegisteredTool[] => []),
    Arr.filter((tool) => !isReadOnly(tool)),
  );
  for (const tool of writers) {
    tool.disable();
  }
  return server;
};
