//  The Unlimited Boost Pass a game offers: one flat price that lifts the
//  balance cap on EVERY enabled Boost for a fixed window. Each game has up to
//  two: a timed pass (duration_hours) and one that lasts until the feud ends
//  (until_feud_end), unique per game and kind.
// 
//  Third and last of the three ways Boosts are sold, alongside boost_type (a
//  pack of one boost) and boost_combo (a pack of each boost at once). Where
//  those two credit a wallet, this one credits nothing — while a pass is live
//  the activate endpoint simply stops asking the wallet whether the player can
//  afford the boost.
// 
//  That is the whole difference, and it is deliberately the only one: the pass
//  lifts the CAP, never the per-attempt rule. A player holding a live pass
//  still fires at most one boost of each type per run, exactly like a player
//  paying pack by pack, so the pass buys volume across a session and never an
//  advantage inside a single attempt.
// 
//  Like boost_type and boost_combo, this row never lists which boost_keys it
//  covers — "every enabled boost_type row for this game" IS the pass's scope,
//  so nothing here needs updating when a boost is added or retired.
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
    int duration_hours?=24 filters=min:1
  
    // Flat price for one pass, in minor units (cents). Road Hopper and Astray
    // are seeded at 2499 ($24.99) for a 24-hour window.
    int price_cents filters=min:1
  
    text currency?=usd filters=trim
  
    // Display order in the buy panel, alongside boost_type and boost_combo
    int sort_order?
  
    bool enabled?
    
    // true: the pass lasts until the feud ends (settlement sets expires_at to
    // the feud's end_time) instead of duration_hours from purchase.
    bool until_feud_end?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree|unique"
      field: [
        {name: "game_id", op: "asc"}
        {name: "until_feud_end", op: "asc"}
      ]
    }
  ]

  guid = "icJnl1oj8bvuDIb1nFWwxSk_MSk"
  items = [
    {
      id            : 1
      created_at    : 1789249122307
      game_id       : 2
      name          : "Unlimited Boost Pass"
      description   : "All Boosts unlimited for 24 hours. One of each per attempt."
      duration_hours: 24
      price_cents   : 1999
      currency      : "usd"
      sort_order    : 3
      enabled       : true
      until_feud_end: false
    }
    {
      id            : 2
      created_at    : 1789249122551
      game_id       : 1
      name          : "Unlimited Boost Pass"
      description   : "All Boosts unlimited for 24 hours. One of each per attempt."
      duration_hours: 24
      price_cents   : 1999
      currency      : "usd"
      sort_order    : 3
      enabled       : true
      until_feud_end: false
    }
    {
      id            : 3
      created_at    : 1789519753922
      game_id       : 6
      name          : "Unlimited Boost Pass"
      description   : "All Boosts unlimited for 24 hours. One of each per attempt."
      duration_hours: 24
      price_cents   : 1999
      currency      : "usd"
      sort_order    : 3
      enabled       : true
      until_feud_end: false
    }
    {
      id            : 4
      created_at    : 1794339707807
      game_id       : 2
      name          : "Whole-Feud Unlimited Boost Pass"
      description   : "All Boosts unlimited until this feud ends. One of each per attempt."
      duration_hours: 24
      price_cents   : 2999
      currency      : "usd"
      sort_order    : 4
      enabled       : true
      until_feud_end: true
    }
    {
      id            : 5
      created_at    : 1794339707807
      game_id       : 1
      name          : "Whole-Feud Unlimited Boost Pass"
      description   : "All Boosts unlimited until this feud ends. One of each per attempt."
      duration_hours: 24
      price_cents   : 2999
      currency      : "usd"
      sort_order    : 4
      enabled       : true
      until_feud_end: true
    }
    {
      id            : 6
      created_at    : 1794339707807
      game_id       : 6
      name          : "Whole-Feud Unlimited Boost Pass"
      description   : "All Boosts unlimited until this feud ends. One of each per attempt."
      duration_hours: 24
      price_cents   : 2999
      currency      : "usd"
      sort_order    : 4
      enabled       : true
      until_feud_end: true
    }
  ]
}
