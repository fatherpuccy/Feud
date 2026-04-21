// Background email job queue — holds pending outbound email tasks for async processing
table email_job {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    text type filters=trim|min:1
    json payload?
    enum status {
      values = ["pending", "processing", "sent", "failed"]
    }
  
    timestamp processed_at?
    text error?
    int attempts?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree"
      field: [{name: "status", op: "asc"}, {name: "created_at", op: "asc"}]
    }
  ]

  tags = ["email", "queue"]
  guid = "ncqHaDLBPakqxvHxxdErywqnIKg"
}