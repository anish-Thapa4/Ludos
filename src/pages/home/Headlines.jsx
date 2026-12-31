import { read, save } from "../../utils/storage.js";
import { storyLibrary } from "../../utils/feedLibrary.mjs";
import { SourceLogo } from "../../components/SourceLogo.jsx";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@anish-thapa4/forma";
import { ArrowUpRight } from "lucide-react";
import { ClubCrest } from "../../components/ClubCrest.jsx";
import { MatchButton } from "../../components/MatchButton.jsx";
import { popularClubs } from "../../utils/clubs.js";
import { scheduleFor, gameKey, score } from "../../utils/matchday.mjs";
import { date } from "../../utils/football.js";
import { tr } from "../../utils/i18n.js";
import news from "./news.json";
import "./headlines.css";

function collect(data, now) {
  const seen = new Set();
  const games = scheduleFor(data, popularClubs)
    .reverse()
    .filter((game) => {
      if (
        !game.done ||
        game.teams.length !== 2 ||
        game.teams.some((t) => t.score == null) ||
        Date.parse(game.date) > now
      )
        return false;
      const ids = game.teams
        .map((t) => t.id)
        .filter((id) => popularClubs.includes(id));
      const fresh = ids.some((id) => !seen.has(id));
      ids.forEach((id) => seen.add(id));
      return fresh;
    });
  const links = new Set();
  const stories = Object.values(news)
    .flat()
    .filter(({ published, url }) => {
      const age = now - Date.parse(published);
      if (age < 0 || age > 7 * 86400000 || links.has(url)) return false;
      links.add(url);
      return true;
    })
    .sort((a, b) => b.published.localeCompare(a.published));
  const queue = ["Injuries", "Team news", "News"].map((category) =>
    stories.filter((s) => s.category === category),
  );
  const items = [];
  while (games.length || queue.some((list) => list.length)) {
    for (const list of queue) {
      if (games.length) items.push({ game: games.shift() });
      if (list.length) items.push(list.shift());
    }
  }
  return items;
}

export default function Headlines({ data, now, still }) {
  const items = useMemo(() => collect(data, now), [data, now]);
  const [index, setIndex] = useState(0);
  const [focused, setFocused] = useState(false);
  const [reading, setReading] = useState(false);
  const [reduce, setReduce] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const count = items.length;
  const manual = still || reduce;
  useEffect(() => {
    if (manual || focused || reading || count < 2) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), 8000);
    return () => clearTimeout(timer);
  }, [manual, focused, reading, index, count]);
  if (!count) return null;
  const { game, category, headline, url, published } = items[index % count];
  function mark() {
    const library = storyLibrary(read("feedLibrary"));
    save(
      "feedLibrary",
      storyLibrary({ ...library, read: [url, ...library.read] }),
    );
  }
  const content = game ? (
    <MatchButton game={game} className="headline-item">
      <small>
        {game.competition} · {date(game.date)}
      </small>
      <span className="headline-result">
        <span>
          <ClubCrest team={game.teams[0]} size={36} />
          {game.teams[0].name}
        </span>
        <Badge>{score(game)}</Badge>
        <span>
          {game.teams[1].name}
          <ClubCrest team={game.teams[1]} size={36} />
        </span>
      </span>
    </MatchButton>
  ) : (
    <a
      className="headline-item"
      href={url}
      onClick={mark}
      onAuxClick={(e) => e.button === 1 && mark()}
      target="_blank"
      rel="noreferrer"
    >
      <small>
        <SourceLogo />
        {tr(category)} · ESPN · {date(published)} <ArrowUpRight size={13} />
      </small>
      <span lang="en">{headline}</span>
    </a>
  );
  return (
    <section
      className="home-headlines card"
      aria-label={tr("Home headlines")}
      onMouseEnter={() => setReading(true)}
      onMouseLeave={() => setReading(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <svg
        aria-hidden="true"
        className="pitch-lines"
        viewBox="0 0 960 156"
        preserveAspectRatio="none"
      >
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(960 0) scale(-1 1)" : undefined}>
            <path d="M26 0v156M26 15h90v126H26M26 47h32v62H26M116 45a40 40 0 0 1 0 66" />
            <circle cx="90" cy="78" r="2" />
          </g>
        ))}
      </svg>
      <div className="headline-body">
        <div key={url ?? gameKey(game)}>{content}</div>
      </div>
    </section>
  );
}
