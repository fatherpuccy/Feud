//  Catalogue of the Boosts a game offers. One row per boost, per game.
// 
//  Boosts share no mechanics between games, so this table is what makes them
//  data rather than code: adding a boost to a game is a row, and pricing moves
//  without a deploy. Only Road Hopper has rows today (transparent / jetpack /
//  skip).
// 
//  A row is only ever safe to enable once the game's own JS implements the
//  effect for that boost_key. Selling a boost the game ignores takes the
//  player's money and does nothing, so `enabled` is the last thing to flip.
table boost_type {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int game_id {
      table = "game_library"
    }
  
    // Stable machine key the game JS switches on, e.g. "transparent".
    // Never rename one of these without shipping the game change first.
    text boost_key filters=trim|min:1
  
    // Player-facing name, e.g. "Jet Pack Boost"
    text name filters=trim|min:1
  
    // Player-facing copy describing what this boost does
    text description? filters=trim
  
    // Short muted clip of the effect, shown under the description in the buy
    // panel. Optional: a row without one just renders its text.
    video? demo_video?
  
    // Boosts are sold in packs, never singly.
    int bundle_size?=4 filters=min:1
  
    int bundle_price_cents filters=min:1
    text currency?=usd filters=trim
  
    // Effect window. Null falls back to $env.BOOST_DURATION_MS. Instant
    // boosts (Skip) use 1, the smallest value feud_boost_activation's min:1
    // filter accepts, so the audit row doesn't claim a window that never ran.
    int duration_ms?
  
    // Display order in the buy panel and the in-game control strip
    int sort_order?
  
    bool enabled?
  
    // One of the game's two starter boosts: granted free at registration and
    // the player's picks until they choose others. Any other enabled boost
    // has to be picked from "Browse more boosts" first.
    bool free_default?

    // Price of ONE use, in USD cents, under the prepaid balance model
    // (docs/boost_balance_spec.md). Unset or 0 = this boost cannot be paid
    // for from the balance.
    int use_price_cents? filters=min:0
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "game_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "game_id", op: "asc"}, {name: "boost_key", op: "asc"}]
    }
  ]

  guid = "98H8m6zQESkW-45phaVyjLwUxLk"
}