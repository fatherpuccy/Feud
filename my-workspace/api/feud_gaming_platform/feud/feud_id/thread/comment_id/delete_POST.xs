// Delete one of your own comments in the threaded comment section as a registered
// player. Soft delete: replies under it stay visible.
query "feud/{feud_id}/thread/{comment_id}/delete" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int comment_id filters=min:1
    int player_id filters=min:1
    text player_token? filters=trim
  }

  stack {
    function.run "comments/resolve_player" {
      input = {
        feud_id     : $input.feud_id
        player_id   : $input.player_id
        player_token: $input.player_token
      }
    } as $player

    db.get feud_comment {
      field_name = "id"
      field_value = $input.comment_id
    } as $comment

    precondition ($comment != null && $comment.feud_id == $input.feud_id) {
      error_type = "notfound"
      error = "Comment not found"
    }

    precondition (($comment.author_type|first_notnull:"player") == "player" && $comment.feud_player_id == $player.id) {
      error_type = "accessdenied"
      error = "You can only delete your own comments."
    }

    precondition (($comment.is_deleted|first_notnull:false) == false) {
      error_type = "inputerror"
      error = "This comment was already deleted."
    }

    db.edit feud_comment {
      field_name = "id"
      field_value = $comment.id
      data = {
        is_deleted: true
        deleted_at: "now"|to_timestamp
        deleted_by: "author"
      }
    } as $deleted_comment

    conditional {
      if (($comment.parent_comment_id|first_notnull:0) > 0) {
        db.query feud_comment {
          where = $db.feud_comment.parent_comment_id == $comment.parent_comment_id && $db.feud_comment.is_deleted == false
          return = {type: "count"}
        } as $reply_total

        db.edit feud_comment {
          field_name = "id"
          field_value = $comment.parent_comment_id
          data = {reply_count: $reply_total}
        } as $updated_parent
      }
    }
  }

  response = {
    comment_id: $comment.id
    deleted   : true
  }
  guid = "NShDUVpezPgjmqvUD2u7Lhxl5E0"
}
