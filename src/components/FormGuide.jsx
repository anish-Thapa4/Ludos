// Renders the last five results from a team’s form array.
export function FormGuide({ team }) {
  return (
    <span className="form">
      {team.form.map((x, i) => (
        <i key={i} className={x}>
          {x}
        </i>
      ))}
    </span>
  );
}
