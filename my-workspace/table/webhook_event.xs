// Deduplication log for incoming Finix webhook events.
// Prevents double-processing when Finix delivers the same event more than once.
// The unique index on event_id is the guard — insert fails on duplicate, caught by try_catch in the webhook handler.
table webhook_event {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    text event_id filters=trim
    text event_type filters=trim
    text entity_type filters=trim
    json raw_payload?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree|unique", field: [{name: "event_id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {
      type : "btree"
      field: [
        {name: "entity_type", op: "asc"}
        {name: "created_at", op: "desc"}
      ]
    }
  ]

  tags = ["payment", "webhook"]
  guid = "Y_pgwktww7KlAXBNMTDwz6Xu3iA"
}