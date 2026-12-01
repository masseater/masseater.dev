import { Option, pipe } from "effect";
import type { ReactNode } from "react";

import { VideoList } from "#/entities/video/index.ts";
import { usePickedVideos } from "#/pages/home/api/pickup.ts";

type Posted = Readonly<{ uploader: string | null; publishedAt: string | null }>;

const posted = ({ uploader, publishedAt }: Posted): string =>
  pipe(
    Option.fromNullOr(uploader),
    Option.orElse(() => Option.fromNullOr(publishedAt)),
    Option.getOrElse(() => ""),
  );

export const PickedVideos = (): ReactNode => (
  <VideoList section="pickup" videos={usePickedVideos()} describe={posted} />
);
