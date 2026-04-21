table referral {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // Indicates if the referral has been approved (referred player completed payment)
    bool approved?
  
    // Indicates if the referred player's payment granted the referrer a retry
    bool retry_granted?
  
    // Indicates if the referrer already used this retry opportunity
    bool retry_used?
  
    // The date/time when the retry was granted
    date? retry_date?
  
    // Feud-specific referral (player-to-player only)
    int feud_id {
      table = "feud"
    }
  
    // The feud_player who made the referral (their username is the referral code)
    int referrer_player_id {
      table = "feud_player"
    }
  
    // The feud_player who used the referral code
    int referred_player_id {
      table = "feud_player"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree"
      field: [{name: "referrer_player_id", op: "asc"}]
    }
    {
      type : "btree"
      field: [{name: "referred_player_id", op: "asc"}]
    }
  ]

  guid = "qdqG7MaMiFjWc62HRE-FyK1pQpA"
}