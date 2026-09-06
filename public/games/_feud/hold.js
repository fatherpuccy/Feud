/**
 * Feud pre-game hold.
 *
 * The parent page shows a 3-2-1 countdown over this frame while the game loads,
 * then posts { type: "feud_game_start" } when it ends. Until that arrives, every
 * clock the game can read is frozen, so a game whose timer starts at load still
 * measures zero elapsed time during the countdown and begins counting exactly
 * when the countdown finishes.
 *
 * This is deliberately game-agnostic: it needs no knowledge of any game's
 * internals, which is what makes it work for hexahedral, whose timer origin is
 * captured inside a minified bundle and cannot be reached any other way.
 *
 * Must load BEFORE the game's own scripts — a game that reads a clock at module
 * load (hexahedral does) has to see the frozen one.
 */
(function () {
  // Only hold when embedded by the Feud page. Opening a game directly (local
  // testing) must behave exactly as it always did.
  if (window.top === window) return;

  var realDateNow = Date.now;
  var hasPerf = typeof performance !== 'undefined' && typeof performance.now === 'function';
  var realPerfNow = hasPerf ? performance.now.bind(performance) : null;
  var realRaf =
    typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : null;

  var held = true;
  var frozenDate = realDateNow();
  var frozenPerf = realPerfNow ? realPerfNow() : 0;
  // Real milliseconds spent held. Subtracted from every clock after release so
  // the game sees an unbroken timeline that simply started late.
  var heldMs = 0;

  Date.now = function () {
    return held ? frozenDate : realDateNow() - heldMs;
  };

  if (realPerfNow) {
    performance.now = function () {
      return held ? frozenPerf : realPerfNow() - heldMs;
    };
  }

  // rAF timestamps come from the browser, not from performance.now, so they
  // need the same treatment or a loop that derives delta from them would run
  // through the hold.
  if (realRaf) {
    window.requestAnimationFrame = function (cb) {
      return realRaf(function (t) {
        cb(held ? frozenPerf : t - heldMs);
      });
    };
  }

  function release() {
    if (!held) return;
    held = false;
    heldMs = realDateNow() - frozenDate;
  }

  window.addEventListener('message', function (event) {
    var data = event && event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'feud_game_start') release();
  });

  // Safety net: never leave a game frozen because the parent failed to send the
  // signal (older parent build, message lost, opened in an unexpected embed).
  // A game that runs slightly early beats a game that never starts.
  window.setTimeout(release, 15000);
})();
