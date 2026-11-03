table feud_player {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    text full_name?
    text email?

    // The email reduced to the inbox it reaches (email/canonicalize): Gmail
    // dots and any +tag removed. Duplicate checks compare this, so aliases of
    // one inbox can't register twice. Null on rows from before 2026-11-02.
    text email_canonical?

    text phone?
    text username?
  
    // Photo the player uploaded at registration. Empty means the page shows the
    // generated BeanHead avatar instead.
    image? profile_picture?
  
    password password? filters=min:8|minAlpha:1|minDigit:1
  
    // Legacy SHA-256 password storage kept only for migration of older rows.
    text password_hash?
  
    // Google account subject id when the player registered/logs in via Google Sign-In
    text google_sub?
  
    text referral_code?
    text referrer_code_used?
    int score_time_ms? filters=min:0
    enum status {
      values = ["registered", "attempted", "retried", "disqualified", "winner"]
    }
  
    // Attempts granted by successful payments or referral bonuses
    int attempts_available? filters=min:0
  
    // Boosts the player currently holds for this feud. Incremented only by a
    // Stripe-verified purchase (functions/payment/boost_credit) and decremented
    // only by a server-side activation. The client never writes this.
    int boosts_available? filters=min:0
  
    // Session token for player authentication during gameplay
    text session_token?
  
    // Rank snapshot before the player's most recent best-time improvement (for rank change display)
    int prev_rank?
  
    // The two boost_keys this player picked to use in their attempts. Null
    // until they pick, which means the game's free defaults (see
    // functions/feud/boost_loadout_resolve).
    json boost_loadout?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "feud_id", op: "asc"}, {name: "id", op: "asc"}]
    }
  ]

  guid = "zXL_017HbObsWPviM6SXpINpf0s"
}