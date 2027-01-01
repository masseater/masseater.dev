# monkey-test

This workspace monkey-tests everything the owner runs, every day: the published CLIs, the public pages, the desktop screens and the MCP tools. It also black-box tests the tools that generate output from user input, such as the documentation site that `agent-visualize skills` builds, by feeding them what a user would get wrong: extremely long names and unbroken strings, huge tables, deep nesting, empty fields, odd Unicode and many pages, then checking how the output looks at phone, tablet and desktop widths in light and dark. Do not keep a hand-written list of targets. The desktop screens come from the Tauri apps under `apps/` of every public repository, each served by its own dev server from a fresh clone.

`monkey-test --seed <n>` repeats a run with the same random choices. To test the tools of an MCP server that only the portal reaches, write the server's read-only tools to a file and run `monkey-test --portal-tools <file> --portal-server <server> --seed <n>`, which prints a plan of calls. Run the plan through the portal, save the results and run the same command with `--portal-outcomes <file>` added to judge them.

## Testing an MCP server through the portal

The portal (`masseater-mcp`) passes arguments to its upstream servers without validating them, so wrong types, long texts and control characters reach the server as they are. Never ask the owner for another sign-in or a token.

1. Choose from `portal_list_servers` every server the owner runs. Leave out the ones that call a paid or writing API of a third party.
2. Call `codemode.tools()` with `portal_codemode_search` and write the `name`, `inputSchema` and `annotations` of the tools whose `annotations.readOnlyHint` is `true` to the tools file.
3. Print the plan, put it in place of `__PLAN__` below and run it with `portal_codemode_execute`. It returns only the kind of each outcome, never a value that a tool returned.
4. Save the returned array and judge it with `--portal-outcomes`.

```js
async () => {
  const plan = __PLAN__;
  const expand = (value) =>
    Array.isArray(value)
      ? value.map(expand)
      : value && typeof value === "object"
        ? "$repeat" in value
          ? value.$repeat.repeat(value.times)
          : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, expand(item)]))
        : value;
  const run = async ({ tool, arguments: args }) => {
    let timer;
    const late = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("monkey-timeout")), 30000);
    });
    try {
      await Promise.race([codemode[tool](expand(args)), late]);
      return { kind: "answered" };
    } catch (error) {
      const message = String(error && error.message !== undefined ? error.message : error);
      return message === "monkey-timeout"
        ? { kind: "timeout" }
        : { kind: "error", message: message.slice(0, 200) };
    } finally {
      clearTimeout(timer);
    }
  };
  const outcomes = [];
  for (let at = 0; at < plan.length; at += 8) {
    outcomes.push(...(await Promise.all(plan.slice(at, at + 8).map(run))));
  }
  return outcomes;
};
```

The portal hides whether the order of `tools/list` is stable, lost connections (`mcp-crash`) and violations of `outputSchema`. Test a server that needs those checks directly with `MONKEY_ACCESS_TOKENS` as well.
