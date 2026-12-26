import { Loading } from "@anish-thapa4/forma";
import { lazy, Suspense } from "react";
import { tr } from "../utils/i18n.js";

const ClubMatchList = lazy(() => import("./ClubMatchList.jsx"));

// Expanded standings and club profiles only need this after the table loads.
export function ClubMatches(props) {
  return (
    <Suspense fallback={<Loading label={tr("Loading matches…")} />}>
      <ClubMatchList {...props} />
    </Suspense>
  );
}
