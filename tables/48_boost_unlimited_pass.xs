// The Unlimited Boost Pass a game offers: one flat price that lifts the
// balance cap on EVERY enabled Boost for a fixed window. One row per game.
//
// Third and last of the three ways Boosts are sold, alongside boost_type (a
// pack of one boost) and boost_combo (a pack of each boost at once). Where
// those two credit a wallet, this one credits nothing — while a pass is live
// the activate endpoint simply stops asking the wallet whether the player can
// afford the boost.
//
// That is the whole difference, and it is deliberately the only one: the pass
// lifts the CAP, never the per-attempt rule. A player holding a live pass
// still fires at most one boost of each type per run, exactly like a player
// paying pack by pack, so the pass buys volume across a session and never an
// advantage inside a single attempt.
//
// Like boost_type and boost_combo, this row never lists which boost_keys it
// covers — "every enabled boost_type row for this game" IS the pass's scope,
// so nothing here needs updating when a boost is added or retired.
table boost_unlimited_pass {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int game_id {
      table = "game_library"
    }

    // Player-facing name, e.g. "Unlimited Boost Pass"
    text name filters=trim|min:1

    // Player-facing copy describing the window and what it lifts
    text description? filters=trim

    // How long the pass stays live from the moment it is paid for. Hours
    // rather than boost_type's duration_ms because this is a purchase window,
    // not an effect window — the two are unrelated and sharing units would
    // invite confusing one for the other.
    int duration_hours?=12 filters=min:1

    // Flat price for one pass, in minor units (cents). Road Hopper and Astray
    // are both seeded at 2999 ($29.99) for a 12-hour window.
    int price_cents filters=min:1
    text currency?=usd filters=trim

    // Display order in the buy panel, alongside boost_type and boost_combo
    int sort_order?=0

    bool enabled?=false
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree|unique", field: [{name: "game_id", op: "asc"}]}
  ]
  guid = "icJnl1oj8bvuDIb1nFWwxSk_MSk"
}
