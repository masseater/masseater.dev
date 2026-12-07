import { contentSecurityPolicy as policyOf } from "@r_masseater/masseater-utils/security-headers";
import { BACKDROP_STYLE_HASH } from "@r_masseater/masseater-utils/ui/backdrop-palette";
import { Boolean as Bool } from "effect";

const BLOB_WORKERS = ["blob:"] as const;

export const contentSecurityPolicy = ({
  scriptHashes,
  blobWorkers,
}: Readonly<{
  scriptHashes: readonly string[];
  blobWorkers: boolean;
}>): string =>
  policyOf({
    script: scriptHashes,
    style: [BACKDROP_STYLE_HASH],
    styleAttr: true,
    image: ["blob:"],
    ...Bool.match(blobWorkers, {
      onFalse: () => ({}),
      onTrue: () => ({ worker: BLOB_WORKERS }),
    }),
  });
