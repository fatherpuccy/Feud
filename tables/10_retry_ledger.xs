// Logs each time a referrer earns a retry from an approved referral.
table retry_ledger {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // The referrer who earned the retry.
    int user? {
      table = "user"
    }
  
    // The specific referral that granted the retry.
    int referral? {
      table = "referral"
    }
  
    // The number of retries granted. Defaults to 1, allowing for future flexibility to grant more.
    int retries_granted?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "gin", field: [{name: "xdo", op: "jsonb_path_op"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
}