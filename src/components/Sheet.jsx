import { Dialog } from "@anish-thapa4/forma";
export function Sheet({ title, children, close }) {
  const settings = title === "Settings";
  return (
    <Dialog
      title={title}
      close={close}
      variant={settings ? "preferences-dialog" : "club-dialog"}
    >
      <div
        onKeyDown={(event) => {
          if (settings) return;
          const buttons = [...event.currentTarget.querySelectorAll(".choice")];
          const index = buttons.indexOf(event.target);
          if (event.key === "Enter" && event.target.tagName === "INPUT")
            buttons[0]?.click();
          if (["ArrowUp", "ArrowDown"].includes(event.key)) {
            event.preventDefault();
            const next = index + (event.key === "ArrowDown" ? 1 : -1);
            (
              buttons[next] ||
              (next < 0 && event.currentTarget.querySelector("input"))
            )?.focus?.();
          }
        }}
      >
        {children}
      </div>
    </Dialog>
  );
}
