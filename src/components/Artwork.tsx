import { getHourArtwork } from "../data/hours";

interface ArtworkProps {
  hour: number;
}

export default function Artwork({ hour }: ArtworkProps) {
  const artwork = getHourArtwork(hour);

  return (
    <div id="artwork" className="my-auto flex w-full max-w-2xl flex-col items-center">
      {/* Shrink-wrap to the painting; caption uses the image width, not the text width. */}
      <div className="inline-flex max-w-full flex-col items-stretch">
        <img
          key={artwork.image}
          src={artwork.image}
          alt={`${artwork.title} by ${artwork.artist}, ${artwork.date}`}
          className="mx-auto block h-auto w-auto max-h-[min(calc(66.67dvh-2rem),calc(100dvh-16.25rem))] max-w-full shrink-0 object-contain animate-hour-fade lg:max-h-[min(calc(66.67dvh-1.75rem),calc(100dvh-14.75rem))] [@media(max-height:500px)]:max-h-[min(32dvh,calc(100dvh-18.5rem))]"
          loading="eager"
        />
        <div
          className="mt-3 w-0 min-w-full shrink-0 space-y-0.5 text-left text-xs leading-snug transition-colors duration-700"
          style={{ color: "var(--hour-muted)" }}
        >
          <p>{artwork.artist}</p>
          <p>{artwork.title}</p>
          <p>
            {artwork.date}
            <span className="mx-1.5 opacity-50" aria-hidden="true">
              ·
            </span>
            {artwork.period}
          </p>
        </div>
      </div>
    </div>
  );
}
