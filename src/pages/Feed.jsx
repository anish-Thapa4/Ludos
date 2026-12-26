import { useState } from "react";
import { Badge, EmptyState } from "@anish-thapa4/forma";
import { Dropdown } from "../components/Dropdown.jsx";
import { clubNews } from "../data/clubNews.mjs";
import news from "./home/news.json";
import "./reading.css";

export default function Feed({ teams }) {
  const [id, choose] = useState(null);
  const club = teams.find((t) => t.id === id) ?? teams[0];
  const now = Date.now();
  const stories = club ? clubNews(club, news, now) : [];
  return (
    <article className="reading">
      <header>
        <Badge>My Clubs</Badge>
        <h1>{club?.name ?? "Club feed"}</h1>
        <p>ESPN headlines from scheduled updates</p>
      </header>
      {teams.length > 1 && (
        <Dropdown
          label="Club"
          options={teams}
          value={club.id}
          onChange={choose}
        />
      )}
      {!club ? (
        <EmptyState
          title="Choose a club to follow"
          action={<a href="./my-clubs/">Open My Clubs</a>}
        >
          Your primary club’s stories will appear here.
        </EmptyState>
      ) : !stories.length ? (
        <EmptyState title="No matching headlines">
          This edition has no stories tagged with or naming {club.name}. Check
          back after the next update.
        </EmptyState>
      ) : (
        <>
          {now - Date.parse(stories[0].published) > 7 * 86400000 && (
            <p role="status">
              Showing older coverage. No new stories in the past week.
            </p>
          )}
          {stories.map(({ headline, url, published, category }) => (
            <section className="card" key={url}>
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
            </section>
          ))}
        </>
      )}
      <p>
        <a href="./my-clubs/">Manage clubs</a> ·{" "}
        <a href="./sources/">Sources</a>
      </p>
    </article>
  );
}
