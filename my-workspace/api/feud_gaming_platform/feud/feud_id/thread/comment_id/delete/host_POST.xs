// Remove any comment on your own Feud as the host, or delete your own host comment.
// Soft delete: replies under it stay visible.
query "feud/{feud_id}/thread/{comment_id}/delete/host" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int feud_id filters=min:1
    int comment_id filters=min:1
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
      error = "Only the host of this Feud can remove comments."
    }

    db.get feud_comment {
      field_name = "id"
      field_value = $input.comment_id
    } as $comment

    precondition ($comment != null && $comment.feud_id == $feud.id) {
      error_type = "notfound"
      error = "Comment not found"
    }

    precondition (($comment.is_deleted|first_notnull:false) == false) {
      error_type = "inputerror"
      error = "This comment was already deleted."
    }

    var $deleted_by {
      value = "host"
    }

    conditional {
      if ($comment.author_type == "host" && $comment.author_user_id == $auth.id) {
        var.update $deleted_by {
          value = "author"
        }
      }
    }

    db.edit feud_comment {
      field_name = "id"
      field_value = $comment.id
      data = {
        is_deleted: true
        deleted_at: "now"|to_timestamp
        deleted_by: $deleted_by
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
  guid = "V8bKtOd1_u0M386mbockkb6AKQU"
}
