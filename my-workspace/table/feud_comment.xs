table feud_comment {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int host_user_id {
      table = "user"
    }
  
    int feud_player_id {
      table = "feud_player"
    }
  
    text player_username_snapshot filters=trim|min:1
    text message filters=trim|min:1
    text feud_title_snapshot? filters=trim
    text feud_slug_snapshot? filters=trim
    text host_username_snapshot? filters=trim
    text host_reply_message? filters=trim
    timestamp host_reply_at?

    // Official platform answer, posted by a feud_admin on any feud. Kept apart
    // from the host fields so an admin reply never marks the host's question
    // as answered or overwrites what the host wrote.
    int admin_id? {
      table = "feud_admin"
    }
  
    text admin_username_snapshot? filters=trim
    text admin_reply_message? filters=trim
    timestamp admin_reply_at?
    enum status?=open {
      values = ["open", "replied"]
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "host_user_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "ycI2WAqW9d8jKTAHur03s6o5irg"
}