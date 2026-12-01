import { cn } from "../lib/cn";

/** Toggle dev-only Demo/Worst case (nunca aparece no build de produção). */
export function DevDataToggle() {
  if (!import.meta.env.DEV) return null;
  const isWorst =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("data") === "worst";

  return (
    <div className="fixed bottom-3 left-1/2 z-[1000] -translate-x-1/2 rounded-full border border-slate-300 bg-white/90 p-1 text-xs shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/90">
      <button
        onClick={() => {
          window.location.search = "";
        }}
        className={cn(
          "rounded-full px-2 py-0.5",
          !isWorst ? "bg-slate-200 font-semibold dark:bg-slate-700" : "text-slate-500",
        )}
      >
        Demo
      </button>
      <button
        onClick={() => {
          window.location.search = "?data=worst";
        }}
        className={cn(
          "rounded-full px-2 py-0.5",
          isWorst ? "bg-slate-200 font-semibold dark:bg-slate-700" : "text-slate-500",
        )}
      >
        Worst case
      </button>
    </div>
  );
}
