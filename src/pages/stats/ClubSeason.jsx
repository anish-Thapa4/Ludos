import { ClubCups } from "../../components/ClubCups.jsx";
import ClubMatchList from "../../components/ClubMatchList.jsx";
import { scheduleFor } from "../../utils/matchday.mjs";

// The trophy board can open before the selected club's schedules arrive.
export default function ClubSeason({ team, data, hour12 }) {
  const matches = scheduleFor(data, [team.id]);
  return (
    <>
      <ClubCups team={team} />
      <ClubMatchList team={team} games={matches} hour12={hour12} />
    </>
  );
}
