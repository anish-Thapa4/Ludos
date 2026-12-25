import { useState } from "react";
import { Sheet } from "./Sheet.jsx";
import { Tabs } from "./Tabs.jsx";
import { GameDetails } from "./GameDetails.jsx";

export default function KnockoutDetails({ games, close, hour12 }) {
  const [leg, setLeg] = useState(games[0] ? 0 : 1);
  const game = games[leg];
  return (
    <Sheet title={games.length === 1 ? "Final" : "Match details"} close={close}>
      <div className="leg-switcher">
        {games.length > 1 && (
          <Tabs items={["Leg 1", "Leg 2"]} value={leg} onChange={setLeg} />
        )}
        {game ? (
          <>
            <GameDetails
              key={game.eventId ?? game.date}
              game={game}
              code="uefa.champions"
              hour12={hour12}
            />
          </>
        ) : (
          <p>Fixture to be confirmed</p>
        )}
      </div>
    </Sheet>
  );
}
