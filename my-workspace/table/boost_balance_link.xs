// Which feud_player rows may use which boost_balance_account.
//
// A player is linked when they create the account (first top-up), or after
// proving they own it from another feud: the password of a linked player, or
// the same Google account. Until then a player whose email matches an
// existing account sees no balance and can't top it up or spend it.
table boost_balance_link {
  auth = false

  schema {
    int id
    timestamp created_at?=now

    int feud_player_id {
      table = "feud_player"
    }

    int account_id {
      table = "boost_balance_account"
    }

    enum linked_via {
      values = ["created", "password", "google", "referral"]
    }

    // For "password"/"google": the linked player whose credentials matched.
    int proved_with_player_id?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree|unique"
      field: [{name: "feud_player_id", op: "asc"}]
    }
    {type: "btree", field: [{name: "account_id", op: "asc"}]}
  ]
  guid = "FWIBZ6IkVI-d1fVFiq_XRCu5mI8"
}
