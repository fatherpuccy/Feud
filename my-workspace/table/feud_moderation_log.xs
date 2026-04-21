table feud_moderation_log {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int admin_id {
      table = "feud_admin"
    }
  
    int feud_id? {
      table = "feud"
    }
  
    int seller_user_id {
      table = "user"
    }
  
    enum action {
      values = [
        "approve"
        "remove_and_flag"
        "confirm_closure"
        "reject_closure"
      ]
    }
  
    text note? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {type: "btree", field: [{name: "admin_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "seller_user_id", op: "asc"}]}
  ]

  guid = "BFQwkiohkeN8tuXHcPV-myUUad8"
}