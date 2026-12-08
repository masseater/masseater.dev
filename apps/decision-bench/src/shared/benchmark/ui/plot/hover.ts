import type { Option } from "effect";

export type Hover<Msg> = Readonly<{
  active: Option.Option<string>;
  onEnter: (key: string) => Msg;
  onLeave: Msg;
}>;
