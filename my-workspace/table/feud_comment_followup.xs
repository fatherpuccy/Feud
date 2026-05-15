// Stores player follow-up messages posted after a host has replied to a feud_comment.
// Only the original player who created the parent comment may add a follow-up.
table feud_comment_followup {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_comment_id {
      table = "feud_comment"
    }
  
    int feud_id {
      table = "feud"
    }
  
    int feud_player_id {
      table = "feud_player"
    }
  
    text player_username_snapshot filters=trim|min:1
    text message filters=trim|min:1
    bool read_by_host?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree"
      field: [{name: "feud_comment_id", op: "asc"}]
    }
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "read_by_host", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "eqJ3lNiTR0RRJ6lMLtSAi44NkJ0"
}