// Stores per-key request timestamps for sliding-window rate limiting.
// Rows for a given key older than the relevant window are cleaned up
// by the nightly cleanup task (task: cleanup_rate_limit_log).
table rate_limit_log {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    text rl_key
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "rl_key", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  tags = ["rate limiting"]
  guid = "RGBQIVnr6NoABEwRJ-E9ItrXyCc"
}