import { useEffect, useRef } from "react";
import { tr } from "../utils/i18n.js";
import * as about from "../data/content.mjs";
import { Accordion, reducedMotion } from "@anish-thapa4/forma";
import {
  Info,
  ArrowRight,
  Star,
  Newspaper,
  CalendarDays,
  BookOpen,
  ChartColumn,
} from "lucide-react";
import "./about.css";

import {
  domestic,
  european,
  cups,
  seasonYears,
} from "../data/competitions.mjs";
import { current } from "../data/season.js";

/**
 * Renders the About page covering Ludos's purpose, competition scope, data sources, and privacy FAQ.
 */
export function About() {
  return (
    <article className="about">
      <header className="about-hero card">
        <div className="flex items-center gap-3">
          <span className="circle on">
            <Info size={20} />
          </span>
          <div>
            <h1>{tr("About Ludos")}</h1>
            <small>{about.intro}</small>
          </div>
        </div>
        <a className="pill" href="./leagues/">
          {tr("Explore leagues")} <ArrowRight size={16} />
        </a>
      </header>
      <div className="about-layout">
        <aside className="card">
          <h2>Coverage</h2>
          <dl>
            {" "}
            {[
              [domestic.length, "Leagues"],
              [european.length, "European competitions"],
              [cups.length - european.length, "Other cups"],
              [seasonYears(current).length, "Seasons"],
            ].map(([count, label]) => (
              <div key={label}>
                <dt>{label}</dt>
                <Count value={count} />
              </div>
            ))}
          </dl>

          <div className="about-links">
            {[
              ["Sources", "sources", Info],
              ["Match planner", "planner", CalendarDays],
              ["My Clubs", "my-clubs", Star],
              ["Feed", "feed", Newspaper],
              ["Stats", "stats", ChartColumn],
              ["Learn", "learn", BookOpen],
            ].map(([label, path, Icon]) => (
              <a key={path} href={"./" + path + "/"}>
                <Icon size={17} />
                {tr(label)}
                <ArrowRight size={15} />
              </a>
            ))}
          </div>
        </aside>
        <div className="grid gap-4">
          <section className="card">
            <h2>Why Ludos?</h2>
            <p>{about.purpose}</p>
            <p>{about.clubs}</p>
          </section>
          <section className="card">
            <h2>Behind the scores</h2>
            <Accordion
              items={[
                {
                  title: "Where do the numbers come from?",
                  content: (
                    <>
                      <p>{about.sources}</p>
                      <p>
                        Home headlines link to ESPN. Manager names come from
                        dated club records in the{" "}
                        <a href="https://www.kaggle.com/datasets/davidcariboo/player-scores">
                          Transfermarkt archive
                        </a>{" "}
                        and Wikipedia’s league season pages. We leave names out
                        when coverage is missing.
                      </p>
                    </>
                  ),
                },
                {
                  title: "How are trophies and standings counted?",
                  content: (
                    <p>
                      Club honours are checked separately.{" "}
                      <a href="./stats/">{tr("Stats")}</a> lists the sources and
                      competitions included. For points, tie-breakers and
                      European qualification, visit{" "}
                      <a href="./learn/">{tr("Learn")}</a>.
                    </p>
                  ),
                },
                {
                  title: "What happens to my saved clubs?",
                  content: <p>{about.privacy}</p>,
                },
              ]}
            />
          </section>
        </div>
      </div>
      <small className="about-credit">
        <a href="./">{tr("Home")}</a> · Built with React and Forma. Football
        data from ESPN.
      </small>
    </article>
  );
}

function Count({ value }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    let frame, observer;
    function finish() {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      node.textContent = String(value);
    }
    finish();
    if (reducedMotion() || !value || !window.IntersectionObserver) return;
    const row = node.closest("div");
    function play() {
      if (reducedMotion()) return;
      cancelAnimationFrame(frame);
      const start = performance.now();
      function tick(now) {
        const t = Math.min(1, Math.max(0, (now - start) / 800));
        if (reducedMotion() || t === 1) return finish();
        node.textContent = String(Math.floor(value * (1 - (1 - t) ** 3)));
        frame = requestAnimationFrame(tick);
      }
      tick(start);
    }
    observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        play();
        row.addEventListener("mouseenter", play);
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    query.addEventListener("change", finish);
    return () => {
      finish();
      row.removeEventListener("mouseenter", play);
      query.removeEventListener("change", finish);
    };
  }, [value]);
  return (
    <dd className="tabular-nums">
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" ref={ref}>
        {value}
      </span>
    </dd>
  );
}
