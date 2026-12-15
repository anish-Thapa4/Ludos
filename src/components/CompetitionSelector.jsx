import { ChevronsUpDown } from "lucide-react";

export function CompetitionSelector({ title, sub, click }) {
  return (
    <button className="card select" onClick={click}>
      <div>
        <h2>{title}</h2>
        <small>{sub}</small>
      </div>
      <span className="circle">
        <ChevronsUpDown size={17} />
      </span>
    </button>
  );
}
