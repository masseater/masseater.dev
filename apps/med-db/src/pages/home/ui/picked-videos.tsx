import type { ReactNode } from "react";

import { VideoList } from "#/entities/video/index.ts";
import { usePickedVideos } from "#/pages/home/api/pickup.ts";

const partCount = ({ parts }: Readonly<{ parts: readonly unknown[] }>): string =>
  `${parts.length.toString()} パート`;

export const PickedVideos = (): ReactNode => (
  <VideoList section="pickup" videos={usePickedVideos()} describe={partCount} />
);
