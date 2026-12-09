import { Array as Arr, Option, Order, pipe } from "effect";

/** @hime5 three-twelve.voice-room.voice-room */
export type VoiceRoom = Readonly<{
  id: string;
  name: string;
  listeners: number;
  joinable: boolean;
  afk: boolean;
}>;

/** @hime5 three-twelve.voice-room.nobody */
const NOBODY = 0;

const byListeners = Order.mapInput(Order.Number, (room: VoiceRoom) => room.listeners);

export const pickRoom = (rooms: readonly VoiceRoom[]): Option.Option<VoiceRoom> =>
  pipe(
    rooms,
    Arr.filter((room) => room.joinable && !room.afk && room.listeners > NOBODY),
    Arr.match({
      onEmpty: () => Option.none(),
      onNonEmpty: (candidates) => Option.some(Arr.max(candidates, byListeners)),
    }),
  );
