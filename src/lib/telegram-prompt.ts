const KEY = "flatops:telegram-prompt-hidden";

/** Whether this browser closed the card on Home. Storage can be blocked, so failures are ignored. */
export function isTelegramPromptHidden() {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function hideTelegramPrompt() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {}
}
