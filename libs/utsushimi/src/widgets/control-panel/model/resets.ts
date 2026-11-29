export class Resets {
  readonly #list: (() => void)[] = [];

  public readonly add = (reset: () => void): void => {
    this.#list.push(reset);
  };

  public readonly runAll = (): void => {
    for (const reset of this.#list) {
      reset();
    }
  };
}
