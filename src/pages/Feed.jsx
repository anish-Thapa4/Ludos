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
import { useStored } from "../utils/useStored.js";
import { codes, competitionNames } from "../data/competitions.mjs";
import { clubPath } from "../data/routes.mjs";
import {
  bookmarkLimit,
  readHistory,
  markSelection,
  edition,
  searchStories,
  storyLibrary,
} from "../utils/feedLibrary.mjs";
import news from "./home/news.json";
import "./reading.css";
import "./feed.css";

const views = ["Latest", "Unread", "Saved", "History"];
const competitions = Object.keys(news).filter((c) => codes.includes(c));

export default function Feed({ teams, clubs }) {
  const [params] = useState(() => new URLSearchParams(location.search));
  const [id, choose] = useState(() =>
    clubs[params.get("club")]
      ? params.get("club")
      : competitions.includes(params.get("competition"))
        ? "explore"
        : "all",
  );
  const [view, select] = useState(
    () => views.find((v) => v.toLowerCase() === params.get("view")) ?? "Latest",
  );
  const [query, search] = useState("");
  const [category, setCategory] = useState("");
  const [competition, setCompetition] = useState(() =>
    competitions.includes(params.get("competition"))
      ? params.get("competition")
      : "",
  );
  const [collection, open] = useState("");
  const [stored, update] = useStored("feedLibrary");
  const library = storyLibrary(stored);
  const [undo, setUndo] = useState(null);
  function change(next) {
    update(storyLibrary({ ...library, ...next }));
  }
  const club = clubs[id]?.[0];
  const saved = view === "Saved";
  const historyView = view === "History";
  const channel = !saved && !historyView;
  const explore = !club && (!teams.length || id === "explore");
  const now = Date.now();
  const folders = [
    ...new Set(library.saved.map((s) => s.folder).filter(Boolean)),
  ].sort();
  const folder = folders.includes(collection) ? collection : "";
  const stories = saved
    ? library.saved.filter((s) => !folder || s.folder === folder)
    : historyView
      ? readHistory(library, edition(news, [], now))
      : edition(
          competition ? { [competition]: news[competition] } : news,
          explore ? [] : club ? [club] : teams,
          now,
        );
  const unread = view === "Unread";
  const filtered = searchStories(stories, query, tr).filter(
    (story) =>
      (!category || story.category === category) &&
      (!unread || !library.read.includes(story.url)),
  );
  const toRead = filtered.filter((s) => !library.read.includes(s.url));
  const canUndo = undo && stored === undo.next;
  function markAll() {
    const next = markSelection(library, toRead);
    setUndo({ previous: library.read, next });
    update(next);
  }
  function assign(url, name) {
    change({
      saved: library.saved.map((s) =>
        s.url === url ? { ...s, folder: name } : s,
      ),
    });
  }
  const full = library.saved.length >= bookmarkLimit;
  const searching = !!query.trim();
  const canExplore =
    saved || historyView || unread || !explore || category || competition;
  const empty =
    searching || category || (competition && channel)
      ? "No matching headlines"
      : historyView
        ? "No reading history"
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
            : historyView
              ? tr("Reading history")
              : (club?.name ?? tr(explore ? "All stories" : "Your feed"))}
        </h1>
        {saved ? (
          <small>
            {tr("Saved on this device")} · {library.saved.length} /{" "}
            {bookmarkLimit}
          </small>
        ) : historyView ? (
          <small>
            {tr("Read stories still in this edition or your bookmarks.")}
          </small>
        ) : club ? (
          <a href={clubPath(club)}>{tr("Club profile")}</a>
        ) : (
          !teams.length && <p>{tr("Follow clubs to personalise your feed.")}</p>
        )}
      </header>
      <div className="feed-filters">
        <Segments
          shortTooltip
          label={tr("Club Feed")}
          values={views}
          value={view}
          onChange={(v) => {
            select(v);
            open("");
            setCategory("");
          }}
        />
        <div className="feed-search">
          {channel && (!!teams.length || !!club) && (
            <Dropdown
              label="Club"
              options={[
                ...(teams.length ? [{ id: "all", name: "All My Clubs" }] : []),
                ...(club && !teams.some((t) => t.id === id) ? [club] : []),
                ...teams,
                { id: "explore", name: "All stories" },
              ]}
              value={explore ? "explore" : (club?.id ?? "all")}
              onChange={choose}
            />
          )}
          {saved && !!folders.length && (
            <Dropdown
              label="Collection"
              options={[
                { id: "", name: "All collections" },
                ...folders.map((id) => ({ id, name: "· " + id })),
              ]}
              value={folder}
              onChange={open}
            />
          )}
          <SearchBox query={query} onChange={search} label="Search headlines" />
        </div>
        <div className="feed-tools">
          {channel && (
            <Dropdown
              label="Competition"
              options={[
                { id: "", name: "All competitions" },
                ...competitions.map((id) => ({
                  id,
                  name: competitionNames[codes.indexOf(id)],
                })),
              ]}
              value={competition}
              onChange={setCompetition}
            />
          )}
          <Dropdown
            label="Category"
            options={[
              { id: "", name: "All categories" },
              ...["News", "Injuries", "Team news"].map((id) => ({
                id,
                name: id,
              })),
            ]}
            value={category}
            onChange={setCategory}
          />
          {canUndo ? (
            <Action
              className="pill"
              onClick={() => change({ read: undo.previous })}
            >
              {tr("Undo")} · {tr("Mark as read")}
            </Action>
          ) : (
            toRead.length > 0 && (
              <Action className="pill" onClick={markAll}>
                {tr("Mark all as read")} · {toRead.length}
              </Action>
            )
          )}
        </div>
      </div>
      <span role="status" className="sr-only">
        {filtered.length ? tr(view) + " · " + filtered.length : tr(empty)}
      </span>
      {full && (
        <small role="status">{tr("Remove a bookmark to save another.")}</small>
      )}
      {channel && now - Date.parse(stories[0]?.published) > 7 * 86400000 && (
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
                    setCategory("");
                    setCompetition("");
                    open("");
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
            collection={
              saved && (
                <Collection
                  key={story.folder}
                  story={story}
                  folders={folders}
                  assign={(name) => assign(url, name)}
                />
              )
            }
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

function Story({
  story,
  marked,
  bookmarked,
  full,
  mark,
  bookmark,
  collection,
}) {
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
            {new Date(published).toLocaleDateString(
              document.documentElement.lang,
              {
                dateStyle: "medium",
              },
            )}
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
        {collection}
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

function Collection({ story, folders, assign }) {
  const [editing, edit] = useState(false);
  const [name, change] = useState("");
  return editing ? (
    <form
      className="feed-tools"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) {
          assign(name.trim());
          edit(false);
        }
      }}
    >
      <input
        aria-label={tr("Collection name")}
        value={name}
        onChange={(e) => change(e.target.value)}
        maxLength={32}
        placeholder={tr("Collection name")}
      />
      <Action type="submit" className="pill on" disabled={!name.trim()}>
        {tr("Save")}
      </Action>
      <Action type="button" className="pill" onClick={() => edit(false)}>
        {tr("Cancel")}
      </Action>
    </form>
  ) : (
    <div className="feed-tools">
      {folders.length > 0 && (
        <Dropdown
          label="Collection"
          options={[
            { id: "", name: "Unfiled" },
            ...folders.map((id) => ({ id, name: "· " + id })),
          ]}
          value={story.folder ?? ""}
          onChange={assign}
        />
      )}
      <Action className="pill" onClick={() => edit(true)}>
        {tr("New collection")}
      </Action>
    </div>
  );
}
