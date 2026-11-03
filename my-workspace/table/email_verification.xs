// A 6-digit code emailed to a player signing up for a feud. The account is
// only created once the code is confirmed: verify_code hands back a one-time
// token, and register_player consumes it. Stops fake players made up for
// referral rewards, since each one now needs a real inbox.
table email_verification {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }

    // As typed, lowercased.
    text email filters=trim|lower

    // The inbox it reaches (email/canonicalize). Codes are looked up by this.
    text email_canonical filters=trim|lower

    // sha256 of the code; the code itself is never stored.
    text code_hash

    timestamp expires_at

    // Wrong guesses so far. The code stops working after 5.
    int attempts?=0

    timestamp verified_at?

    // Handed back once the code is right; register_player requires it.
    text token?

    // When register_player used the token. A token works once.
    timestamp consumed_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree"
      field: [
        {name: "feud_id", op: "asc"}
        {name: "email_canonical", op: "asc"}
      ]
    }
    {type: "btree", field: [{name: "token", op: "asc"}]}
  ]
  guid = "KTeVt2rWh2KZjQjFkHgswFtGgNU"
}
