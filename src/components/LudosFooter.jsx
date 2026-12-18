import { useEffect } from "react";
import { Footer } from "@anish-thapa4/forma";
import { scrollToTop } from "../utils/football.js";
import "./LudosFooter.css";

const links = [
  { label: "About", href: "#about" },
  { label: "Learn", href: "#learn" },
  { label: "Preferences", href: "#preferences" },
];

// Forma renders real links. Consume the fragment once, including in a new tab,
// then let Ludos remember the page as it does for the main navigation.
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
      if (!links.some(({ href }) => href === hash)) return;
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      if (hash === "#preferences") {
        setModal("Settings");
        return;
      }
      navigate(hash === "#about" ? 5 : 2);
      setCompact(false);
      scrollToTop();
    }
    followLink();
    window.addEventListener("hashchange", followLink);
    return () => window.removeEventListener("hashchange", followLink);
  }, [navigate, setCompact, setModal]);

  return (
    <div className="ludos-footer">
      <Footer links={links}>
        Ludos · ESPN
        <span className="footer-update">
          {" "}
          · Updated{" "}
          {new Date(updated).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}{" "}
          · Local kickoffs ({hour12 ? 12 : 24}h)
        </span>
      </Footer>
    </div>
  );
}
