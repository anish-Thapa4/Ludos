import { Copy } from "lucide-react";
import { useState } from "react";
import { Tabs } from "./Tabs.jsx";

export function SettingsPanel({ theme, setTheme }) {
  let [files, load] = useState(null),
    [f, pick] = useState("src/App.jsx"),
    [copied, copy] = useState(false);
  return (
    <div className="pad">
      <Tabs
        items={["System", "Light", "Dark"]}
        value={theme}
        onChange={setTheme}
      />
      <button
        className="pill"
        onClick={async () => load(await (await fetch("./source.json")).json())}
      >
        View source code
      </button>
      {files && (
        <>
          <div className="flex items-center justify-between my-4">
            <select value={f} onChange={(e) => pick(e.target.value)}>
              {Object.keys(files).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button
              onClick={async () => {
                await navigator.clipboard.writeText(files[f]);
                copy(true);
                setTimeout(() => copy(false), 1500);
              }}
            >
              <Copy size={16} />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre>
            {files[f].split("\n").map((s, i) => (
              <div key={i}>
                {i + 1} {s}
              </div>
            ))}
          </pre>
        </>
      )}
    </div>
  );
}
