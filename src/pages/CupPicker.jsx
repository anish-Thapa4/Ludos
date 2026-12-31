import { useState } from "react";
import { Dialog } from "../components/Dialog.jsx";
import { Action, EmptyState } from "@anish-thapa4/forma";
import { Trophy as EmptyIcon, Check, ChevronDown } from "lucide-react";
import { SearchBox } from "../components/SearchBox.jsx";
import { competitionNames, northAmerica } from "../data/competitions.mjs";
import { tr } from "../utils/i18n.js";

const cupName = (id) => (id === 20 ? "MLS Cup Playoffs" : competitionNames[id]);
const groups = [
  ["North America", northAmerica],
  ["European", [4, 16, 17]],
  ["Domestic", [5, 6, 9, 11, 13, 18]],
  ["Super cups", [8, 10, 12, 14, 19]],
  ["Minor", [7]],
];
const normalize = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export function CupPicker({ cup, select }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const label = tr("Choose a cup");
  const matches = groups
    .map(([group, ids]) => [
      group,
      ids.filter((id) =>
        normalize(group + " " + cupName(id)).includes(normalize(query.trim())),
      ),
    ])
    .filter(([, ids]) => ids.length);
  return (
    <div className="select card ludos-picker">
      <Action
        className="picker-trigger field"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label + ", " + cupName(cup)}
        onClick={() => {
          setQuery("");
          setOpen(true);
        }}
      >
        <span>{cupName(cup)}</span>
        <ChevronDown size={16} />
      </Action>
      {open && (
        <Dialog title={label} variant="cup-picker" close={() => setOpen(false)}>
          {(dismiss) => (
            <>
              <SearchBox label="Find a cup" query={query} onChange={setQuery} />
              <div
                role="listbox"
                aria-label={label}
                onKeyDown={(e) => {
                  const items = [
                    ...e.currentTarget.querySelectorAll('[role="option"]'),
                  ];
                  const i = items.indexOf(e.target);
                  const next = {
                    ArrowDown: i + 1,
                    ArrowUp: i - 1,
                    Home: 0,
                    End: items.length - 1,
                  }[e.key];
                  if (next != null && items.length) {
                    e.preventDefault();
                    items[(next + items.length) % items.length].focus();
                  }
                }}
              >
                {matches.map(([group, ids]) => (
                  <section key={group} role="group" aria-label={group}>
                    <h3>{group}</h3>
                    {ids.map((id) => (
                      <Action
                        key={id}
                        role="option"
                        aria-selected={id === cup}
                        onClick={() => {
                          select(id);
                          dismiss();
                        }}
                      >
                        {cupName(id)}
                        {id === cup && <Check size={17} />}
                      </Action>
                    ))}
                  </section>
                ))}
              </div>
              {!matches.length && (
                <EmptyState
                  icon={<EmptyIcon size={24} />}
                  title="No matching cups"
                >
                  Try another name or clear the search.
                </EmptyState>
              )}
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
