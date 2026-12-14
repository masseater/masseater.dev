import { Effect, Option } from "effect";
import { Command, Component } from "effect/ui";

/** @hime5 plover-todo.thrown.todo */
interface Todo {
  readonly meta: { readonly tag: string };
}

/** @hime5 plover-todo.thrown.lost */
const LOST = Option.getOrUndefined(Option.none<Todo>());

/** @hime5 plover-todo.thrown.rounds */
const rounds = { next: 0 };

const later = (fail: () => void): Effect.Effect<Component.Noop> =>
  Effect.sync(() => {
    globalThis.queueMicrotask(fail);
  }).pipe(Effect.as(Component.noop));

const isLost = (todo: unknown): todo is Todo => todo === LOST;

const tagOf = (todo: unknown): string => {
  if (isLost(todo)) {
    return todo.meta.tag;
  }
  return "";
};

/**
 * Reads a property of `undefined` outside any Effect, so that the browser
 * reports a TypeError nobody catches.
 *
 * @hime5 plover-todo.thrown.throw-type-error
 * @stability experimental
 */
export const ThrowTypeError = Command.make("failures/ThrowTypeError", {}, () =>
  later(() => {
    tagOf(LOST);
  }),
);

/**
 * Throws, from one line, an error whose message names a new todo each time.
 *
 * @hime5 plover-todo.thrown.throw-with-id
 * @stability experimental
 */
export const ThrowWithId = Command.make("failures/ThrowWithId", {}, () =>
  later(() => {
    rounds.next += 1;
    throw new Error(`todo ${String(rounds.next)} is gone`);
  }),
);

/**
 * A command of the browser that dies.
 *
 * @hime5 plover-todo.thrown.die-in-browser
 * @stability experimental
 */
export const DieInBrowser = Command.make("failures/DieInBrowser", {}, () =>
  Effect.die(new Error("the browser command died")),
);
