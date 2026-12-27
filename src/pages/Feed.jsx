import { Newspaper as EmptyIcon } from "lucide-react";
import { ClubFeedLink } from "../components/ClubFeedLink.jsx";
import { SourceLogo } from "../components/SourceLogo.jsx";
import { useState } from "react";
import { Badge, EmptyState } from "@anish-thapa4/forma";
import { Dropdown } from "../components/Dropdown.jsx";
import { clubNews } from "../data/clubNews.mjs";
import news from "./home/news.json";
import "./reading.css";

export default function Feed({ teams }) {
  const [id, choose] = useState("all");
  const club = teams.find((t) => t.id === id);
  const now = Date.now();
  const stories = [
    ...new Map(
      (club ? [club] : teams)
        .flatMap((team) => clubNews(team, news, now))
        .map((story) => [story.url, story]),
    ).values(),
  ].sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  return (
    <article className="reading">
      <header>
        <Badge>My Clubs</Badge>
        <h1>{club?.name ?? "Your feed"}</h1>
        <p>ESPN headlines from scheduled updates</p>
      </header>
      {teams.length > 1 && (
        <Dropdown
          label="Club"
          options={[{ id: "all", name: "All My Clubs" }, ...teams]}
          value={club?.id ?? "all"}
          onChange={choose}
        />
      )}
      {!teams.length ? (
        <EmptyState
          icon={<EmptyIcon size={24} />}
          title="Choose a club to follow"
          action={<a href="./my-clubs/">Open My Clubs</a>}
        >
          Your clubs’ stories will appear here.
        </EmptyState>
      ) : !stories.length ? (
        <EmptyState
          icon={<EmptyIcon size={24} />}
          title="No matching headlines"
        >
          This edition has no stories tagged with or naming{" "}
          {club?.name ?? "your clubs"}. Check back after the next update.
        </EmptyState>
      ) : (
        <>
          {now - Date.parse(stories[0].published) > 7 * 86400000 && (
            <p role="status">
              Showing older coverage. No new stories in the past week.
            </p>
          )}
          {stories.map(({ headline, url, published, category }) => (
            <section className="card news-card" key={url}>
              <SourceLogo />
              <article>
                <small>
                  {category} ·{" "}
                  <time dateTime={published}>
                    {new Date(published).toLocaleDateString(undefined, {
                      dateStyle: "medium",
                    })}
                  </time>
                </small>
                <h2>
                  <a href={url} target="_blank" rel="noreferrer">
                    {headline}
                  </a>
                </h2>
                <small>ESPN · Opens in a new tab</small>
              </article>
            </section>
          ))}
        </>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <ClubFeedLink inline href="./my-clubs/" label="My Clubs" />
        <ClubFeedLink inline href="./sources/" label="Sources" />
      </div>
    </article>
  );
}
