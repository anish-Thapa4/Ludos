import { useState } from "react";
export function SourceLogo() {
  const [failed, fail] = useState(false);
  return failed ? (
    <b className="source-mark">ESPN</b>
  ) : (
    <img
      className="source-mark"
      src="https://a.espncdn.com/favicon.ico"
      onError={() => fail(true)}
      alt="ESPN"
      width="28"
      height="28"
    />
  );
}
