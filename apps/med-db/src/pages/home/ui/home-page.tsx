import type { ReactNode } from "react";

import { FeaturedVideos } from "./featured-videos.tsx";
import { Hero } from "./hero.tsx";
import { RandomPickup } from "./random-pickup.tsx";

export const HomePage = (): ReactNode => (
  <div className="flex flex-col gap-12">
    <Hero />
    <RandomPickup />
    <FeaturedVideos />
  </div>
);
