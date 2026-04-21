// Immutable audit trail for all financial state changes.
// Written by utils/log_audit_event on every payment, dispute, and order mutation.
table audit_log {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int user_id?
    text endpoint? filters=trim
    int feud_id?
    int dispute_id?
    text action filters=trim
    json before_state?
    json after_state?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {
      type : "btree"
      field: [
        {name: "user_id", op: "asc"}
        {name: "created_at", op: "desc"}
      ]
    }
    {
      type : "btree"
      field: [
        {name: "feud_id", op: "asc"}
        {name: "created_at", op: "desc"}
      ]
    }
    {
      type : "btree"
      field: [
        {name: "dispute_id", op: "asc"}
        {name: "created_at", op: "desc"}
      ]
    }
  ]

  tags = ["audit", "finance"]
  guid = "RuK7Xz_PmEb-sUPyRYCt2Y_A4n4"
}