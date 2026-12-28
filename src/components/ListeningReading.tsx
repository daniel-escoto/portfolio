import { useState } from "react";
import listeningDataJson from "../data/listening.json";
import readingDataJson from "../data/reading.json";

interface MusicItem {
  title: string;
  artist: string;
  coverImage: string;
}

interface BookItem {
  title: string;
  author: string;
  coverImage: string;
}

const listeningData = listeningDataJson as MusicItem[];
const readingData = readingDataJson as BookItem[];

/** Temporary: hide Reading tab/content. Flip to true to restore. */
const SHOW_READING = false;

export default function ListeningReading() {
  const [activeTab, setActiveTab] = useState<"listening" | "reading">(
    "listening"
  );

  return (
    <div
      id="library"
      className="flex items-center justify-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
    >
      <div className="w-full max-w-2xl">
        <h2
          className="mb-1 text-2xl font-normal tracking-tight transition-colors duration-700 sm:text-3xl"
          style={{ color: "var(--hour-text)" }}
        >
          My Library
        </h2>
        {SHOW_READING ? (
          <div
            className="mb-8 flex space-x-6 border-b transition-colors duration-700"
            style={{ borderColor: "var(--hour-border)" }}
          >
            <button
              onClick={() => setActiveTab("listening")}
              className="rounded-sm pb-3 text-sm font-medium transition-colors duration-700 focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-base"
              style={{
                color:
                  activeTab === "listening"
                    ? "var(--hour-text)"
                    : "var(--hour-muted)",
                borderBottom:
                  activeTab === "listening"
                    ? "2px solid var(--hour-text)"
                    : "2px solid transparent",
                outlineColor: "var(--hour-accent)",
              }}
            >
              Listening
            </button>
            <button
              onClick={() => setActiveTab("reading")}
              className="rounded-sm pb-3 text-sm font-medium transition-colors duration-700 focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-base"
              style={{
                color:
                  activeTab === "reading"
                    ? "var(--hour-text)"
                    : "var(--hour-muted)",
                borderBottom:
                  activeTab === "reading"
                    ? "2px solid var(--hour-text)"
                    : "2px solid transparent",
                outlineColor: "var(--hour-accent)",
              }}
            >
              Reading
            </button>
          </div>
        ) : (
          <p
            className="mb-8 text-sm font-medium transition-colors duration-700 sm:text-base"
            style={{ color: "var(--hour-muted)" }}
          >
            Listening
          </p>
        )}

        {SHOW_READING && activeTab === "reading" ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6">
            {readingData.map((item, index) => (
              <div
                key={index}
                className="group transition-transform duration-300 hover:scale-[1.02]"
              >
                <div
                  className="mb-2.5 aspect-2/3 overflow-hidden rounded-sm transition-colors duration-700"
                  style={{ backgroundColor: "var(--hour-surface)" }}
                >
                  <img
                    src={item.coverImage}
                    alt={`${item.title} by ${item.author}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <h3
                  className="line-clamp-2 text-sm font-medium leading-snug transition-colors duration-700"
                  style={{ color: "var(--hour-text)" }}
                >
                  {item.title}
                </h3>
                <p
                  className="mt-0.5 truncate text-xs leading-snug transition-colors duration-700"
                  style={{ color: "var(--hour-muted)" }}
                >
                  {item.author}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6">
            {listeningData.map((item, index) => (
              <div
                key={index}
                className="group min-w-0 transition-transform duration-300 hover:scale-[1.02]"
              >
                <div
                  className="mb-2.5 aspect-square overflow-hidden rounded-sm transition-colors duration-700"
                  style={{ backgroundColor: "var(--hour-surface)" }}
                >
                  <img
                    src={item.coverImage}
                    alt={`${item.title} by ${item.artist}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <h3
                  className="line-clamp-2 text-sm font-medium leading-snug transition-colors duration-700"
                  style={{ color: "var(--hour-text)" }}
                >
                  {item.title}
                </h3>
                <p
                  className="mt-0.5 truncate text-xs leading-snug transition-colors duration-700"
                  style={{ color: "var(--hour-muted)" }}
                >
                  {item.artist}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
