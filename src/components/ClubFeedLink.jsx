import { ArrowRight } from "lucide-react";
export function ClubFeedLink({ onClick, inline = false }) {
  return (
    <a
      onClick={
        onClick
          ? (e) => {
              e.preventDefault();
              onClick();
            }
          : undefined
      }
      className={"pill club-feed w-fit" + (inline ? "" : " ml-auto mb-3")}
      href="./feed/"
    >
      Club Feed <ArrowRight size={16} />
    </a>
  );
}
