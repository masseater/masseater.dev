export class Toggle {
  #on: boolean;

  public constructor(on: boolean) {
    this.#on = on;
  }

  public get on(): boolean {
    return this.#on;
  }

  public readonly set = (on: boolean): void => {
    this.#on = on;
  };
}
