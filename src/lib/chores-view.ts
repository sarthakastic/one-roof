export type ChoresView = "list" | "board";

const KEY = "flatops:chores-view";

/** The layout this browser used last. Storage can be blocked, so failures are ignored. */
export function getChoresView(): ChoresView {
  try {
    return localStorage.getItem(KEY) === "board" ? "board" : "list";
  } catch {
    return "list";
  }
}

export function setChoresView(view: ChoresView) {
  try {
    localStorage.setItem(KEY, view);
  } catch {}
}
