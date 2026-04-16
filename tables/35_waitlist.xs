// Stores emails of users who want to be notified when user sign-up is re-enabled
table waitlist {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    email email
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree|unique", field: [{name: "email", op: "asc"}]}
  ]

  tags = ["waitlist"]
}
