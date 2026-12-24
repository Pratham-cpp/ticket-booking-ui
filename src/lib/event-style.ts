import type { EventIcon } from "./api";

/** The picture and the two poster colours for each kind of event. The API sends only the code. */
export const EVENT_STYLE: Record<EventIcon, { image: string; from: string; to: string }> = {
  MUSIC: { image: "/icons/music.png", from: "#4c1d7a", to: "#e0457b" },
  THEATRE: { image: "/icons/theatre.png", from: "#6d1a28", to: "#e2703a" },
  COMEDY: { image: "/icons/comedy.png", from: "#a8480a", to: "#f7b733" },
  SPORTS: { image: "/icons/sports.png", from: "#075e43", to: "#6cc04a" },
  MOVIE: { image: "/icons/movie.png", from: "#1a2747", to: "#4c7bd9" },
  CONFERENCE: { image: "/icons/conference.png", from: "#0c4350", to: "#3fb8af" },
  FESTIVAL: { image: "/icons/festival.png", from: "#8f1380", to: "#ff9e3d" },
  OTHER: { image: "/icons/other.png", from: "#3d4160", to: "#a08fa8" },
};

export function posterBackground(icon: EventIcon): string {
  const { from, to } = EVENT_STYLE[icon];
  return `radial-gradient(circle at 75% 15%, rgb(255 255 255 / 0.28), transparent 45%), linear-gradient(140deg, ${from}, ${to})`;
}
