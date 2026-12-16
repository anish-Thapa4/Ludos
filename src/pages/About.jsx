import { revealOnEntry } from "../utils/motion.js";
import { Star, ChartNoAxesColumn, Trophy, BookOpen } from "lucide-react";
const features = [
  [
    Star,
    "My Clubs",
    "Expand a team in any table and tap the star. Its results, form and upcoming matches are gathered in My Clubs.",
  ],
  [
    ChartNoAxesColumn,
    "Leagues",
    "Follow the Premier League, Bundesliga, La Liga, Serie A and Champions League. The colour key above each table explains the qualifying places.",
  ],
  [
    Trophy,
    "Cups and Stats",
    "Follow knockout rounds from the draw to the final, then compare the trophies clubs have won over the years.",
  ],
  [
    BookOpen,
    "Learn",
    "Open the book in the toolbar for a guide to standings, qualification and tournament formats.",
  ],
];
// A short introduction reached from the arch in the header.
export function About() {
  return (
    <article className="about">
      <div className="card flex flex-col items-center gap-3 px-6 py-8 text-center">
        <img src="./football.svg" alt="" width={58} height={58} />
        <h1>About Ludos</h1>
        <p className="max-w-md">
          A personal football dashboard for checking where your clubs stand, who
          they play next and what they’ve won.
        </p>
      </div>
      <div className="my-5 grid gap-3 sm:grid-cols-2">
        {features.map(([Icon, title, description]) => (
          <section ref={revealOnEntry} className="card p-5" key={title}>
            <Icon size={20} />
            <h3 className="mt-3 mb-1">{title}</h3>
            <p>{description}</p>
          </section>
        ))}
      </div>
      <h3>Data and privacy</h3>
      <p className="mt-2">
        ESPN supplies tables, fixtures and crests. Ludos refreshes weekly and
        keeps the last saved data if a feed fails. Trophy records are checked
        separately and linked on Stats. Your saved clubs and preferences stay in
        this browser.
      </p>
      <p className="mt-3">Built with React, Tailwind CSS and Vite.</p>
    </article>
  );
}
