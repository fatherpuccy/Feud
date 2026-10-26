// A player who joined a feud with another player's referral code (their
// username in that feud). When the referred player's first Boost purchase of
// any kind settles, the referrer gets a free Unlimited Boost Pass on the same
// feud, once. Separate from the legacy `referral` table, which belonged to the
// retired paid-entry system.
table player_referral {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }

    int referrer_player_id {
      table = "feud_player"
    }

    int referred_player_id {
      table = "feud_player"
    }

    // pending until the referred player's first purchase settles. "no_pass"
    // means that purchase settled but the game sells no Unlimited Pass to give.
    enum status {
      values = ["pending", "rewarded", "no_pass"]
    }

    timestamp rewarded_at?

    // The purchase that triggered the reward: kind is boost, combo or pass.
    text trigger_purchase_kind?

    int trigger_purchase_id?

    // The comp feud_boost_unlimited_purchase row granted to the referrer.
    int reward_pass_purchase_id?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree"
      field: [{name: "referrer_player_id", op: "asc"}]
    }
    {
      type : "btree|unique"
      field: [{name: "referred_player_id", op: "asc"}]
    }
  ]
  guid = "BlkFu5zSUUpmoAppVOe4VRaolGw"
}
