// Reply to an Ask the Host comment as the authenticated feud owner.
query "feud/{feud_id}/comments/{comment_id}/reply" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int feud_id filters=min:1
    int comment_id filters=min:1
    text message filters=trim|min:1
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
    precondition ($feud.user_id == $auth.id) {
      error_type = "accessdenied"
      error = "Only the feud host can reply to comments"
    }
  
    db.query feud_comment {
      where = $db.feud_comment.id == $input.comment_id && $db.feud_comment.feud_id == $input.feud_id
      return = {type: "single"}
    } as $comment
  
    precondition ($comment != null) {
      error_type = "notfound"
      error = "Comment not found"
    }
  
    db.edit feud_comment {
      field_name = "id"
      field_value = $comment.id
      data = {
        feud_id                 : $comment.feud_id
        host_user_id            : $comment.host_user_id
        feud_player_id          : $comment.feud_player_id
        player_username_snapshot: $comment.player_username_snapshot
        message                 : $comment.message
        feud_title_snapshot     : $comment.feud_title_snapshot
        feud_slug_snapshot      : $comment.feud_slug_snapshot
        host_username_snapshot  : ($auth.username|first_notnull:($auth.name|first_notnull:$auth.email))|trim
        host_reply_message      : $input.message
        host_reply_at           : "now"
        status                  : "replied"
      }
    } as $updated_comment
  }

  response = $updated_comment
  guid = "Fr3c2qaISgn4K492kljmcIX3gJE"
}