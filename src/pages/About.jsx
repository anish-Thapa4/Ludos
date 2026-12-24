import { tr } from "../utils/i18n.js";
import * as about from "../data/content.mjs";
import { Accordion, Badge } from "@anish-thapa4/forma";
import { ArrowUpRight, ArrowRight, Star } from "lucide-react";
import "./about.css";

import { Stadium } from "./Stadium.jsx";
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
        <Stadium />
        <div className="about-copy">
          <span>{tr("About Ludos")}</span>
          <h1>{about.headline}</h1>
          <p>{about.intro}</p>
          <a href="./leagues/">
            {tr("Explore leagues")} <ArrowRight size={17} />
          </a>
        </div>
      </header>
      <dl className="about-numbers" aria-label="Coverage">
        {[
          [domestic.length, "Leagues"],
          [european.length, "European competitions"],
          [cups.length - european.length, "Other cups"],
          [seasonYears(current).length, "Seasons"],
        ].map(([count, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
      <div className="about-columns">
        <section>
          <Badge>Our story</Badge>
          <h2>Why Ludos?</h2>
          <p>{about.purpose}</p>
          <p>{about.clubs}</p>
          <a href="./my-clubs/">
            <Star size={16} /> {tr("My Clubs")} <ArrowUpRight size={16} />
          </a>
        </section>
        <section>
          <Badge>FAQ</Badge>
          <h2>Behind the scores</h2>
          <Accordion
            items={[
              {
                title: "Where do the numbers come from?",
                content: <p>{about.sources}</p>,
              },
              {
                title: "How are trophies and standings counted?",
                content: (
                  <p>
                    Club honours are checked separately.{" "}
                    <a href="./stats/">{tr("Stats")}</a> lists the sources and
                    competitions included. For points, tie-breakers and European
                    qualification, visit <a href="./learn/">{tr("Learn")}</a>.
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
      <small className="about-credit">
        <a href="./">{tr("Home")}</a> · Built with React and Forma. Football
        data from ESPN.
      </small>
    </article>
  );
}
