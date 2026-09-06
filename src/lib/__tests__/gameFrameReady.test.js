import { isGameDocumentLoaded } from "../gameFrameReady";

describe("isGameDocumentLoaded", () => {
  const frameAt = (href) => ({ contentWindow: { location: { href } } });

  it("accepts a frame showing the game", () => {
    expect(isGameDocumentLoaded(frameAt("https://feuds.ca/games/road-hopper/index.html"))).toBe(true);
  });

  it("rejects the placeholder document a fresh frame starts on", () => {
    expect(isGameDocumentLoaded(frameAt("about:blank"))).toBe(false);
  });

  it("rejects a frame with nothing in it yet", () => {
    expect(isGameDocumentLoaded(frameAt(""))).toBe(false);
    expect(isGameDocumentLoaded({ contentWindow: null })).toBe(false);
    expect(isGameDocumentLoaded(null)).toBe(false);
  });

  it("accepts a cross-origin frame, which can only be one that navigated", () => {
    const frame = {
      get contentWindow() {
        throw new DOMException("Blocked a frame from accessing a cross-origin frame.");
      },
    };
    expect(isGameDocumentLoaded(frame)).toBe(true);
  });
});
