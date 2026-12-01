import type { ReactNode } from "react";

import { FeaturedVideos } from "./featured-videos.tsx";
import { Hero } from "./hero.tsx";

export const HomePage = (): ReactNode => (
  <div className="flex flex-col gap-12">
    <Hero />
    <FeaturedVideos />
  </div>
);
