// Combo bundle: one purchase that credits N of every enabled Boost a game
// offers, at one flat price. One row per game.
//
// Like boost_type, this is what makes the combo data rather than code: a
// combo row never lists which boost_keys it includes. "Every enabled
// boost_type row for this game" IS the combo's contents, so adding or
// removing a boost from the combo is just flipping `enabled` on its
// boost_type row — there is no combo-side bookkeeping to update when the
// catalogue changes.
table boost_combo {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int game_id {
      table = "game_library"
    }

    // Player-facing name, e.g. "Boost Combo Pack"
    text name filters=trim|min:1

    // Player-facing copy describing what the combo includes
    text description? filters=trim

    // How many of EACH currently-enabled boost_type this combo grants — not
    // a total across all boosts.
    int bundle_size?=3 filters=min:1
    int bundle_price_cents filters=min:1
    text currency?=usd filters=trim

    // Display order, e.g. alongside boost_type rows in the buy panel
    int sort_order?=0

    bool enabled?=false
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree|unique", field: [{name: "game_id", op: "asc"}]}
  ]
  guid = "9lJirLVQ20avgsDJSalAPaviKkg"
}
