import { useEffect, useState } from "react";
import { Action, Badge, EmptyState } from "@anish-thapa4/forma";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  CircleCheck,
  Mail,
  Newspaper,
  Share2,
} from "lucide-react";
import { ClubFeedLink } from "../components/ClubFeedLink.jsx";
import { SourceLogo } from "../components/SourceLogo.jsx";
import { SearchBox } from "../components/SearchBox.jsx";
import { Segments } from "../components/Tabs.jsx";
import { Dropdown } from "../components/Dropdown.jsx";
import { tr } from "../utils/i18n.js";
import { read, save } from "../utils/storage.js";
import {
  bookmarkLimit,
  edition,
  searchStories,
  storyLibrary,
} from "../utils/feedLibrary.mjs";
import news from "./home/news.json";
import "./reading.css";
import "./feed.css";

const load = () => storyLibrary(read("feedLibrary"));

export default function Feed({ teams }) {
  const [id, choose] = useState("all");
  const [view, select] = useState("Latest");
  const [query, search] = useState("");
  const [library, update] = useState(load);
  useEffect(() => {
    const refresh = () => update(load());
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  function change(next) {
    const value = storyLibrary({ ...library, ...next });
    save("feedLibrary", value);
    update(value);
  }
  const club = teams.find((t) => t.id === id);
  const saved = view === "Saved";
  const explore = !teams.length || id === "explore";
  const now = Date.now();
  const stories = saved
    ? library.saved
    : edition(news, explore ? [] : club ? [club] : teams, now);
  const unread = view === "Unread";
  const filtered = searchStories(stories, query, tr).filter(
    (story) => !unread || !library.read.includes(story.url),
  );
  const full = library.saved.length >= bookmarkLimit;
  const searching = !!query.trim();
  const canExplore = saved || unread || !explore;
  const empty = searching
    ? "No matching headlines"
    : saved
      ? "No saved stories"
      : unread
        ? "No unread stories"
        : "No matching headlines";
  return (
    <article className="reading news-feed">
      <header>
        <Badge>{tr("Club Feed")}</Badge>
        <h1>
          {saved
            ? tr("Saved stories")
            : (club?.name ?? tr(explore ? "All stories" : "Your feed"))}
        </h1>
        {saved ? (
          <small>
            {tr("Saved on this device")} · {library.saved.length} /{" "}
            {bookmarkLimit}
          </small>
        ) : (
          !teams.length && <p>{tr("Follow clubs to personalise your feed.")}</p>
        )}
      </header>
      <div className="feed-filters">
        <Segments
          shortTooltip
          label={tr("Club Feed")}
          values={["Latest", "Unread", "Saved"]}
          value={view}
          onChange={select}
        />
        <div className="feed-search">
          {!saved && !!teams.length && (
            <Dropdown
              label="Club"
              options={[
                { id: "all", name: "All My Clubs" },
                ...teams,
                { id: "explore", name: "All stories" },
              ]}
              value={explore ? "explore" : (club?.id ?? "all")}
              onChange={choose}
            />
          )}
          <SearchBox query={query} onChange={search} label="Search headlines" />
        </div>
      </div>
      <span role="status" className="sr-only">
        {filtered.length ? tr(view) + " · " + filtered.length : tr(empty)}
      </span>
      {full && (
        <small role="status">{tr("Remove a bookmark to save another.")}</small>
      )}
      {!saved && now - Date.parse(stories[0]?.published) > 7 * 86400000 && (
        <p role="status">{tr("No new stories in the past week.")}</p>
      )}
      {!filtered.length && (
        <EmptyState
          icon={saved ? <Bookmark size={24} /> : <Newspaper size={24} />}
          title={tr(empty)}
          action={
            (searching || canExplore) && (
              <Action
                className="pill"
                onClick={() => {
                  if (searching) search("");
                  else {
                    select("Latest");
                    choose("explore");
                  }
                }}
              >
                {tr(searching ? "Clear search" : "Browse all stories")}
              </Action>
            )
          }
        >
          {saved && !searching && tr("Save a story to read it later.")}
        </EmptyState>
      )}
      {filtered.map((story) => {
        const { url } = story;
        const marked = library.read.includes(url);
        const bookmarked = library.saved.some((item) => item.url === url);
        return (
          <Story
            key={url}
            {...{ story, marked, bookmarked, full }}
            mark={() =>
              change({
                read: marked
                  ? library.read.filter((link) => link !== url)
                  : [url, ...library.read],
              })
            }
            bookmark={() =>
              change({
                saved: bookmarked
                  ? library.saved.filter((item) => item.url !== url)
                  : [story, ...library.saved],
              })
            }
          />
        );
      })}
      <div className="flex flex-wrap justify-center gap-2">
        <ClubFeedLink inline href="./my-clubs/" label="My Clubs" />
        <ClubFeedLink inline href="./sources/" label="Sources" />
      </div>
    </article>
  );
}

function Story({ story, marked, bookmarked, full, mark, bookmark }) {
  const { url, headline, published, category } = story;
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);
  async function share() {
    try {
      if (navigator.share)
        return await navigator.share({ title: headline, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch (error) {
      if (error.name !== "AbortError") window.prompt(tr("Copy to share"), url);
    }
  }
  const saveLabel = tr(bookmarked ? "Remove bookmark" : "Save story");
  const readLabel = tr(marked ? "Mark as unread" : "Mark as read");
  return (
    <section className="card news-card" data-read={marked}>
      <article>
        <small className="story-source">
          <SourceLogo /> {tr(category)} ·{" "}
          <time dateTime={published}>
            {new Date(published).toLocaleDateString(undefined, {
              dateStyle: "medium",
            })}
          </time>
        </small>
        <h2>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            onClick={() => !marked && mark()}
            onAuxClick={(event) => event.button === 1 && !marked && mark()}
          >
            <span lang="en">
              {headline} <ArrowUpRight className="inline" size={16} />
            </span>
            <span className="sr-only"> {tr("Opens in a new tab")}</span>
          </a>
        </h2>
        <div className="story-actions">
          <Action onClick={mark}>
            {marked ? <CircleCheck size={17} /> : <Mail size={17} />}
            {readLabel}
          </Action>
          <Action
            title={saveLabel}
            disabled={!bookmarked && full}
            onClick={bookmark}
          >
            <Bookmark size={17} fill={bookmarked ? "currentColor" : "none"} />
            <span>{saveLabel}</span>
          </Action>
          <Action title={tr("Share story")} onClick={share} aria-live="polite">
            {copied ? <Check size={17} /> : <Share2 size={17} />}
            <span>{tr(copied ? "Copied" : "Share story")}</span>
          </Action>
        </div>
      </article>
    </section>
  );
}
