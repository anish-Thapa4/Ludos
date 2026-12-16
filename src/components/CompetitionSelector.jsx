import { ChevronsUpDown } from "lucide-react";

// Opens the competition or round picker from its current title and subtitle.
export function CompetitionSelector({ title, sub, click }) {
  return (
    <button className="card select" onClick={click}>
      <div key={title}>
        <h2>{title}</h2>
        <small>{sub}</small>
      </div>
      <span className="circle">
        <ChevronsUpDown size={17} />
      </span>
    </button>
  );
}
