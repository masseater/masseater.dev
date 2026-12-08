import { PermissionFlagsBits } from "discord-api-types/v10";
import { BigInt as BigInteger } from "effect";

/** @hime5 three-twelve.three-twelve.zone */
export const ZONE = "masseater.dev";

/** @hime5 three-twelve.three-twelve.base-path */
export const BASE_PATH = "/three-twelve";

/** @hime5 three-twelve.three-twelve.play-at */
export const PLAY_AT = { hour: 18, minute: 12 } as const;

/** @hime5 three-twelve.three-twelve.arm-lead */
export const ARM_LEAD = { minutes: 3 } as const;

/** @hime5 three-twelve.three-twelve.startup */
export const STARTUP = { probes: 90, spacing: { seconds: 1 } } as const;

/** @hime5 three-twelve.three-twelve.cron */
export const CRON = `${PLAY_AT.minute - ARM_LEAD.minutes} ${PLAY_AT.hour} * * *`;

/** @hime5 three-twelve.three-twelve.player-image */
export const PLAYER_IMAGE = "PlayerImage";

/** @hime5 three-twelve.three-twelve.player-entrypoint */
export const PLAYER_ENTRYPOINT = ["node", "/app/player.mjs"] as const;

/** @hime5 three-twelve.three-twelve.audio-key */
export const AUDIO_KEY = "3ji12fun.ogg";

/** @hime5 three-twelve.three-twelve.owner-discord-id */
export const OWNER_DISCORD_ID = "687942167217307658";

/** @hime5 three-twelve.three-twelve.invite-permissions */
export const INVITE_PERMISSIONS = String(
  BigInteger.sumAll([
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.Connect,
    PermissionFlagsBits.Speak,
  ]),
);
