import { Badge } from "@anish-thapa4/forma";
const outcomes = { W: "Win", D: "Draw", L: "Loss" };
export function FormGuide({ team }) {
  return (
    <span className="form" aria-label="Last five, oldest first">
      {team.form.map((result, index) => (
        <i key={index} className={result} title={outcomes[result]}>
          <Badge>{result}</Badge>
        </i>
      ))}
    </span>
  );
}
