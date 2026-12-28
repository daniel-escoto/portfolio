import { useLayoutEffect, useRef } from "react";
import Artwork from "./components/Artwork";
import Hero from "./components/Hero";
import WorkExperience from "./components/WorkExperience";
import ListeningReading from "./components/ListeningReading";
import MediaAdmin from "./components/MediaAdmin";
import { useLocalHour } from "./hooks/useLocalHour";
import { useHourTheme } from "./hooks/useHourTheme";

const MAX_CAPTION_GAP = 96;
const MIN_CAPTION_GAP = 28;

export default function App() {
  const hour = useLocalHour();
  useHourTheme(hour);
  const stageRef = useRef<HTMLDivElement>(null);
  const topSpaceRef = useRef<HTMLDivElement>(null);
  const bottomSpaceRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const topSpace = topSpaceRef.current;
    const bottomSpace = bottomSpaceRef.current;
    const artwork = document.getElementById("artwork");
    if (!stage || !topSpace || !bottomSpace || !artwork) return;

    const place = () => {
      const padTop = parseFloat(getComputedStyle(stage).paddingTop) || 0;
      const free = stage.clientHeight - padTop;
      const block = artwork.offsetHeight;
      const leftover = Math.max(0, free - block);
      const tall = block >= free * 0.82;
      let gap = tall ? leftover : leftover / 2;
      if (!tall) gap = Math.min(MAX_CAPTION_GAP, gap);
      gap = Math.max(Math.min(gap, leftover), Math.min(MIN_CAPTION_GAP, leftover));
      const above = Math.max(0, leftover - gap);
      topSpace.style.height = `${above}px`;
      bottomSpace.style.height = `${gap}px`;
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(stage);
    observer.observe(artwork);
    const image = artwork.querySelector("img");
    image?.addEventListener("load", place);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      image?.removeEventListener("load", place);
      window.removeEventListener("resize", place);
    };
  }, [hour]);

  // Show admin panel if URL has ?admin=true (you can remove this component when not needed)
  const showAdmin =
    new URLSearchParams(window.location.search).get("admin") === "true";

  return (
    <div className="min-h-screen transition-colors duration-700 hour-page">
      <div className="flex h-dvh min-h-0 w-full flex-col overflow-x-hidden">
        <div
          ref={stageRef}
          className="flex min-h-0 flex-1 flex-col items-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 lg:px-8"
        >
          <div ref={topSpaceRef} className="w-full shrink-0" aria-hidden="true" />
          <Artwork hour={hour} />
          <div ref={bottomSpaceRef} className="w-full shrink-0" aria-hidden="true" />
        </div>
        <div className="flex shrink-0 flex-col items-center px-4 pb-[max(2.5rem,calc(env(safe-area-inset-bottom,0px)+4.5rem))] sm:px-6 lg:px-8 lg:pb-[max(3.5rem,env(safe-area-inset-bottom))] [@media(max-height:500px)]:pb-[max(3.25rem,calc(env(safe-area-inset-bottom,0px)+2.75rem))]">
          <Hero />
        </div>
      </div>
      <ListeningReading />
      <WorkExperience />
      {showAdmin && <MediaAdmin />}
    </div>
  );
}
