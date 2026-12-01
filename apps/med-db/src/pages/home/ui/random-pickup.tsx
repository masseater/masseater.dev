import type { ReactNode } from "react";

import { useRedraw } from "#/pages/home/model/pickup-round.ts";
import { Button } from "#/shared/ui/button.tsx";
import { SectionHeading } from "#/shared/ui/section-heading.tsx";

import { PickedSongs } from "./picked-songs.tsx";
import { PickedVideos } from "./picked-videos.tsx";

const TITLE = "ランダムピックアップ";

const REDRAW = "もう一度引く";

export const RandomPickup = (): ReactNode => {
  const redraw = useRedraw();
  return (
    <section className="flex min-h-80 flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <SectionHeading title={TITLE} />
        <Button variant="outline" onClick={redraw}>
          {REDRAW}
        </Button>
      </div>
      <PickedVideos />
      <PickedSongs />
    </section>
  );
};
