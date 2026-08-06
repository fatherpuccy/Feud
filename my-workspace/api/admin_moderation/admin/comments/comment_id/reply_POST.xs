// Post the official platform answer on an Ask the Host question.
//
// Unlike the host reply endpoint this is not scoped to one feud: a feud_admin
// may answer any question on any feud. The answer is written to its own
// columns, so it never overwrites the host's reply and never flips the
// comment out of "open" — the host still owes their own answer.
query "admin/comments/{comment_id}/reply" verb=POST {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    int comment_id filters=min:1
    text message filters=trim|min:1|max:2000
  }

  stack {
    db.get feud_comment {
      field_name = "id"
      field_value = $input.comment_id
    } as $comment

    precondition ($comment != null) {
      error_type = "notfound"
      error = "Comment not found."
    }

    db.get feud_admin {
      field_name = "id"
      field_value = $auth.id
    } as $admin

    var $display_name {
      value = ($admin.display_name|first_notnull:"")|trim
    }

    conditional {
      if ($display_name == "") {
        var.update $display_name {
          value = "Feud"
        }
      }
    }

    db.edit feud_comment {
      field_name = "id"
      field_value = $comment.id
      data = {
        admin_id               : $auth.id
        admin_username_snapshot: $display_name
        admin_reply_message    : $input.message
        admin_reply_at         : "now"|to_timestamp
      }
    } as $updated_comment

    var $out {
      value = {
        success: true
        data   : {comment: $updated_comment}
        error  : null
      }
    }
  }

  response = $out
  guid = "Kz0cxqNZfhA_NW9QUfY0M5fwq5M"
}
