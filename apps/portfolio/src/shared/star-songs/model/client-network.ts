import { Array as Arr, String as Str, pipe } from "effect";

/** @hime5 portfolio.client-network.separator */
const SEPARATOR = ":";

/** @hime5 portfolio.client-network.omitted */
const OMITTED = "::";

/** @hime5 portfolio.client-network.hextets */
const HEXTETS = 8;

/** @hime5 portfolio.client-network.network-hextets */
const NETWORK_HEXTETS = 4;

/** @hime5 portfolio.client-network.hex */
const HEX = 16;

/** @hime5 portfolio.client-network.zero */
const ZERO = "0";

/** @hime5 portfolio.client-network.none */
const NONE = 0;

const hextetsOf = (part: string): readonly string[] =>
  pipe(part, Str.split(SEPARATOR), Arr.filter(Str.isNonEmpty));

const canonical = (hextet: string): string => Number.parseInt(hextet, HEX).toString(HEX);

export const clientNetwork = (ip: string): string => {
  if (!Str.includes(SEPARATOR)(ip)) {
    return ip;
  }
  const [leading, ...rest] = pipe(Str.split(ip, OMITTED), Arr.map(hextetsOf));
  const trailing = Arr.flatten(rest);
  const omitted = Arr.makeBy(
    Math.max(HEXTETS - leading.length - trailing.length, NONE),
    () => ZERO,
  );
  return pipe(
    [...leading, ...omitted, ...trailing],
    Arr.take(NETWORK_HEXTETS),
    Arr.map(canonical),
    Arr.join(SEPARATOR),
  );
};
