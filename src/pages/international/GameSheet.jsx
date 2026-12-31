import "../../styles/GameDetails.css";
import { Sheet } from "../../components/Sheet.jsx";
import { Fixtures } from "./Fixtures.jsx";
import { Share } from "../../components/Season.jsx";
import { tr } from "../../utils/i18n.js";
import "./layout.css";
import { isWorld, worldLabel } from "./editions.js";
export default function GameSheet({
  game,
  close,
  hour12,
  name,
  rounds,
  edition = game.edition,
}) {
  const path = "international/?edition=" + edition + "&game=" + game.id;
  return (
    <Sheet title={tr("Match details")} close={close}>
      <div className="national national-team game-details">
        <div className="national-row">
          <b>
            {isWorld(edition)
              ? worldLabel(edition)
              : edition.startsWith("euro")
                ? "EURO " + edition.slice(-4)
                : "Nations League"}
          </b>
          <Share path={path} />
        </div>
        <Fixtures
          games={[game]}
          {...{ name, rounds, hour12, edition }}
          expanded
        />
      </div>
    </Sheet>
  );
}
