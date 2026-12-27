import { ArrowRight } from "lucide-react";
import { tr } from "../utils/i18n.js";
export function ClubFeedLink({
  inline = false,
  href = "./feed/",
  label = "Club Feed",
}) {
  return (
    <a
      className={
        "pill club-feed w-fit no-underline hover:underline" +
        (inline ? "" : " ml-auto mb-3")
      }
      href={href}
    >
      {tr(label)} <ArrowRight size={16} />
    </a>
  );
}
