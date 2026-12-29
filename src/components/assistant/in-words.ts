const WORD_MS = 30;
/** However long the text is, this is the most it's held back. */
const LONGEST_MS = 400;

/** The text comes in uneven lumps of a sentence or so. This hands it on a word at a time. */
export async function* inWords(text: string) {
  const words = text.match(/\s*\S+\s*$|\s*\S+|\s+/g) ?? [];
  if (words.length < 2 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    yield text;
    return;
  }
  const pause = Math.min(WORD_MS, LONGEST_MS / words.length);
  for (const word of words) {
    yield word;
    // Browsers slow timers down a lot in a tab nobody is looking at.
    if (!document.hidden) await new Promise((resolve) => setTimeout(resolve, pause));
  }
}
