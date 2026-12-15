/** @hime5 monkey-test.horde-script.horde */
export type Horde = Readonly<{ seed: number; actions: number }>;

/** @hime5 monkey-test.horde-script.delay-milliseconds */
const DELAY_MILLISECONDS = 8;

export const hordeScript = ({ seed, actions }: Horde): string => `
(async () => {
  const unseen = { showAction: () => undefined };
  const horde = gremlins.createHorde({
    randomizer: new gremlins.Chance(${String(seed)}),
    species: [
      gremlins.species.clicker(unseen),
      gremlins.species.formFiller(unseen),
      gremlins.species.scroller(unseen),
      gremlins.species.typer(unseen),
    ],
    mogwais: [],
    strategies: [gremlins.strategies.distribution({ delay: ${String(DELAY_MILLISECONDS)} })],
  });
  await horde.unleash({ nb: ${String(actions)} });
})()
`;
