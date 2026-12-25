// Detail sheet for a European knockout tie: a leg switcher over the
// shared GameDetails body. Loaded lazily from CupTie so bracket pages
// do not pay for the detail code until a tie is opened.
import { useState } from "react";
import { Sheet } from "./Sheet.jsx";
import { Tabs } from "./Tabs.jsx";
import { GameDetails } from "./GameDetails.jsx";
import { tr } from "../utils/i18n.js";

/**
 * @param {{ games: Array<object|null>, code: string, hour12: boolean,
 *   close: () => void }} props
 *   games: [leg1, leg2] with null for a leg not drawn yet, or [final];
 *   code: ESPN competition code, so Europa/Conference ties fetch and
 *   read saved details for their own competition, not the Champions
 *   League's.
 */
export default function KnockoutDetails({ games, code, close, hour12 }) {
  const [leg, setLeg] = useState(games[0] ? 0 : 1);
  const game = games[leg];
  return (
    <Sheet
      title={games.length === 1 ? tr("Final") : tr("Match details")}
      close={close}
    >
      <div className="leg-switcher">
        {games.length > 1 && (
          <Tabs
            items={[tr("Leg 1"), tr("Leg 2")]}
            value={leg}
            onChange={setLeg}
          />
        )}
        {game ? (
          <GameDetails
            key={game.eventId ?? game.date}
            game={game}
            code={code}
            hour12={hour12}
          />
        ) : (
          <p>{tr("Fixture to be confirmed")}</p>
        )}
      </div>
    </Sheet>
  );
}
