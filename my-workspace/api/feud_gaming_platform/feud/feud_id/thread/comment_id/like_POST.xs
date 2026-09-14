// Like or unlike a comment in the threaded comment section as a registered player.
query "feud/{feud_id}/thread/{comment_id}/like" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int comment_id filters=min:1
    int player_id filters=min:1
    text player_token? filters=trim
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

    precondition ($feud.status == "active") {
      error_type = "accessdenied"
      error = "Comments are only open while the Feud is active."
    }

    function.run "comments/resolve_player" {
      input = {
        feud_id     : $input.feud_id
        player_id   : $input.player_id
        player_token: $input.player_token
      }
    } as $player

    function.run "utils/rate_limit_check" {
      input = {
        key           : "thread_like:" ~ $player.id
        max_requests  : 60
        window_seconds: 60
      }
    } as $like_check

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
      error = "This comment was deleted."
    }

    var $liker_key {
      value = "player:" ~ $player.id
    }

    db.query feud_comment_like {
      where = $db.feud_comment_like.feud_comment_id == $comment.id && $db.feud_comment_like.liker_key == $liker_key
      return = {type: "single"}
    } as $existing

    var $liked {
      value = false
    }

    conditional {
      if ($existing != null) {
        db.del feud_comment_like {
          field_name = "id"
          field_value = $existing.id
        }
      }

      else {
        db.add feud_comment_like {
          data = {
            feud_comment_id        : $comment.id
            feud_id                : $comment.feud_id
            liker_type             : "player"
            feud_player_id         : $player.id
            liker_username_snapshot: ($player.username|first_notnull:"player")|trim
            liker_key              : $liker_key
          }
        } as $new_like

        var.update $liked {
          value = true
        }
      }
    }

    // Recounted rather than incremented, so the stored figure can't drift.
    db.query feud_comment_like {
      where = $db.feud_comment_like.feud_comment_id == $comment.id
      return = {type: "count"}
    } as $like_total

    db.edit feud_comment {
      field_name = "id"
      field_value = $comment.id
      data = {like_count: $like_total}
    } as $updated_comment
  }

  response = {
    comment_id: $comment.id
    liked     : $liked
    like_count: $like_total
  }
  guid = "96p1Gd0ygn2L3yefDppA7-hRjdM"
}
