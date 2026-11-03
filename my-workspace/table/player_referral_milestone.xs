// A referral milestone a player has been rewarded for: every 10 players who
// join a feud with their referral code earn them a free Unlimited Boost Pass
// on that feud, whether or not those players ever buy anything. Separate from
// the per-purchase reward in player_referral, and earned on top of it.
table player_referral_milestone {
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
  
    // Referral count the reward was for: 10, 20, 30...
    int milestone filters=min:1
  
    // The comp feud_boost_unlimited_purchase row granted. 0 when the game
    // sells no Unlimited Pass, so the milestone is still marked as handled.
    int reward_pass_purchase_id?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [
        {name: "referrer_player_id", op: "asc"}
        {name: "milestone", op: "asc"}
      ]
    }
  ]

  guid = "B_yKUS4VtbKHuOCmQx49xtxQHIw"
}