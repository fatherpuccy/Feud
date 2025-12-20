table referral {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    bool approved?
    int referrer_user_id? {
      table = "user"
    }
  
    int referred_user_id? {
      table = "user"
    }
  
    // Indicates if the referred user’s participation granted the referrer a retry.
    bool retry_granted?
  
    // Indicates if the referrer already used this retry opportunity.
    bool retry_used?
  
    // The date/time when the retry was granted.
    date? retry_date?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
}