/** @hime5 fumx-studio.daw.view.lane */
export interface Lane {
  readonly values: ArrayLike<number>;
  readonly low: number;
  readonly high: number;
  readonly log?: number;
  readonly unit: string;
  readonly shade?: boolean;
}

/** @hime5 fumx-studio.daw.view */
export interface View {
  readonly auto?: Readonly<Record<string, Lane>>;
  readonly roots?: readonly number[];
}
