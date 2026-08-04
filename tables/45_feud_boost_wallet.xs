// One Boost balance per player, per feud, per boost type.
//
// Replaces the single feud_player.boosts_available counter, which could only
// ever describe one kind of boost. That column is now unused and left in place
// only so no historical value is destroyed.
//
// Rows are created on demand by functions/payment/40_boost_get_wallet.xs. The
// unique index on (feud_player_id, boost_key) is what keeps a player from
// ending up with two wallets for the same boost if two requests race.
table feud_boost_wallet {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    timestamp updated_at?
    int feud_id {
      table = "feud"
    }

    int feud_player_id {
      table = "feud_player"
    }

    // Matches boost_type.boost_key
    text boost_key filters=trim|min:1

    int balance? filters=min:0

    // Lifetime counters, for support/analytics. Never used for gating.
    int lifetime_purchased? filters=min:0

    int lifetime_used? filters=min:0
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [
        {name: "feud_player_id", op: "asc"}
        {name: "boost_key", op: "asc"}
      ]
    }
  ]

  guid = "cdgOd6pNXsC08O0dPlB_6Ux7iVs"
}