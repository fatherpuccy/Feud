/**
 * Whether an iframe's load event belongs to the game or to the empty
 * placeholder document a browser puts in a freshly created frame.
 *
 * WebKit fires a load event for that placeholder before the real `src` has
 * started downloading. The pre-game 3-2-1 waits for the frame so it never
 * burns while the game is booting, and taking the placeholder's load as the
 * game's start put the count right back where it began: it ran out over a
 * blank frame, and its start signal was posted into a document that had no
 * listener yet.
 *
 * A cross-origin frame cannot be read at all, and that is itself the answer:
 * the frame can only have become cross-origin by navigating away from the
 * placeholder, so this load is the game's.
 */
export const isGameDocumentLoaded = (frame) => {
  try {
    const href = frame?.contentWindow?.location?.href;
    return Boolean(href) && href !== "about:blank";
  } catch (_) {
    return true;
  }
};
