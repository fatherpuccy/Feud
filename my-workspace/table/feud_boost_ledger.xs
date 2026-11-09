//  Append-only audit trail of every change to a Boost wallet.
// 
//  Nothing reads this table to make a decision — feud_boost_wallet.balance is
//  the operational value. This exists so any disputed balance can be
//  reconstructed and so "where did my boost go" is answerable in support.
table feud_boost_ledger {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int feud_player_id {
      table = "feud_player"
    }
  
    // Which wallet moved. Matches boost_type.boost_key.
    text boost_key filters=trim|min:1
  
    // +n on purchase, -1 on activation
    int delta
  
    enum reason {
      values = [
        "purchase"
        "activation"
        "refund"
        "admin_grant"
        "welcome_grant"
        "free_renewal"
        "loadout_pick"
        "referral_reward"
      ]
    }
  
    int purchase_id? {
      table = "feud_boost_purchase"
    }
  
    int activation_id? {
      table = "feud_boost_activation"
    }
  
    // Wallet balance immediately after applying delta
    int balance_after filters=min:0
  
    text note?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "_nPJW9xdVtr9YrARF8TV-vapnTc"
}