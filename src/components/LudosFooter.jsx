import { tr } from "../utils/i18n.js";
import { Page } from "../data/routes.mjs";
import { useEffect } from "react";
import { Footer } from "@anish-thapa4/forma";
import { scrollToTop } from "../utils/football.js";
import snapshotStatus from "virtual:snapshot-status";
const { failureCount } = snapshotStatus;
const links = [
  { label: "International", href: "./international/" },
  { label: "Planner", href: "./planner/" },
  { label: "About", href: "./about/" },
  { label: "Learn", href: "./learn/" },
  { label: "Preferences", href: "./#preferences" },
];

/**
 * Site footer displaying snapshot timestamps and intercepting `#learn`, `#about`, and `#preferences` fragment links.
 * Consumes each fragment once so navigation behaves consistently even when opened in a new tab.
 * @param props
 */
export function LudosFooter({
  navigate,
  setCompact,
  setModal,
  updated,
  hour12,
}) {
  useEffect(() => {
    function followLink() {
      const hash = window.location.hash;
      if (!["#learn", "#about", "#preferences"].includes(hash)) return;
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      if (hash === "#preferences") {
        setModal("Settings");
        return;
      }
      navigate(hash === "#about" ? Page.about : Page.learn);
      setCompact(false);
      scrollToTop();
    }
    followLink();
    window.addEventListener("hashchange", followLink);
    return () => window.removeEventListener("hashchange", followLink);
  }, [navigate, setCompact, setModal]);

  return (
    <div
      className="ludos-footer"
      onClick={(event) => {
        if (
          event.target.closest("a")?.hash === "#preferences" &&
          !event.metaKey &&
          !event.ctrlKey
        ) {
          event.preventDefault();
          setModal("Settings");
        }
      }}
    >
      <Footer links={links.map((link) => ({ ...link, label: tr(link.label) }))}>
        Ludos
        {failureCount > 0 && (
          <span className="snapshot-update">
            {" "}
            · Some feeds unavailable; showing saved data
          </span>
        )}
        {updated && (
          <span className="footer-update">
            {" "}
            · Updated{" "}
            {new Date(updated).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}{" "}
          </span>
        )}
      </Footer>
    </div>
  );
}
