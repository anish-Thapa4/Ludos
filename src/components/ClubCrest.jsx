// Displays the ESPN badge from a team entry at the requested size.
export function ClubCrest({ team, size = 24 }) {
  return (
    <img
      key={team.id}
      loading="lazy"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      alt=""
      src={team.logo}
      onError={(event) => {
        event.currentTarget.style.visibility = "hidden";
      }}
    />
  );
}
