// Post a comment or a reply in the threaded comment section as the Feud host.
query "feud/{feud_id}/thread/post/host" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int feud_id filters=min:1
    text message? filters=trim|max:2000
  
    // Comment being replied to; empty for a new top-level comment.
    int parent_comment_id?
  
    // Either an uploaded picture or a Giphy GIF, never both.
    image? media_image?
  
    text gif_url? filters=trim
    int media_width?
    int media_height?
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
      error = "Only the host of this Feud can post as the host."
    }
  
    function.run "utils/rate_limit_check" {
      input = {
        key           : "thread_post_host_burst:" ~ $auth.id
        max_requests  : 1
        window_seconds: 3
      }
    } as $burst_check
  
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $host
  
    var $host_name {
      value = ($host.username|first_notnull:"Host")|trim
    }
  
    conditional {
      if (($host_name|strlen) == 0) {
        var.update $host_name {
          value = "Host"
        }
      }
    }
  
    var $message {
      value = $input.message|first_notnull:""
    }
  
    var $gif_url {
      value = $input.gif_url|first_notnull:""
    }
  
    var $has_image {
      value = $input.media_image != null
    }
  
    var $has_gif {
      value = ($gif_url|strlen) > 0
    }
  
    precondition (($message|strlen) > 0 || $has_image || $has_gif) {
      error_type = "inputerror"
      error = "Write something or attach a picture."
    }
  
    precondition (($has_image && $has_gif) == false) {
      error_type = "inputerror"
      error = "Attach either a picture or a GIF, not both."
    }
  
    // Only Giphy's own media hosts, so a comment can't embed an arbitrary URL.
    var $gif_host_ok {
      value = ($gif_url|starts_with:"https://media.giphy.com/") || ($gif_url|starts_with:"https://media0.giphy.com/") || ($gif_url|starts_with:"https://media1.giphy.com/") || ($gif_url|starts_with:"https://media2.giphy.com/") || ($gif_url|starts_with:"https://media3.giphy.com/") || ($gif_url|starts_with:"https://media4.giphy.com/") || ($gif_url|starts_with:"https://i.giphy.com/")
    }
  
    precondition ($has_gif == false || $gif_host_ok) {
      error_type = "inputerror"
      error = "That GIF link isn't supported."
    }
  
    var $parent {
      value = null
    }
  
    var $depth {
      value = 0
    }
  
    var $root_id {
      value = null
    }
  
    conditional {
      if (($input.parent_comment_id|first_notnull:0) > 0) {
        db.get feud_comment {
          field_name = "id"
          field_value = $input.parent_comment_id
        } as $found_parent
      
        precondition ($found_parent != null && $found_parent.feud_id == $feud.id) {
          error_type = "notfound"
          error = "The comment you're replying to no longer exists."
        }
      
        precondition (($found_parent.is_deleted|first_notnull:false) == false) {
          error_type = "inputerror"
          error = "You can't reply to a deleted comment."
        }
      
        precondition (($found_parent.depth|first_notnull:0) < 10) {
          error_type = "inputerror"
          error = "This thread is too deep to reply to."
        }
      
        var.update $parent {
          value = $found_parent
        }
      
        var.update $depth {
          value = ($found_parent.depth|first_notnull:0) + 1
        }
      
        var.update $root_id {
          value = $found_parent.root_comment_id|first_notnull:$found_parent.id
        }
      }
    }
  
    // Anyone can reach the platform's moderators by typing "@feud" (any case)
    // in a comment, the host included.
    var $flagged_for_admin {
      value = $message|to_lower|contains:"@feud"
    }
  
    // The host's own comments never count as something the host still has to
    // answer.
    db.add feud_comment {
      data = {
        feud_id                 : $feud.id
        host_user_id            : $feud.user_id
        feud_player_id          : null
        player_username_snapshot: $host_name
        host_username_snapshot  : $host_name
        message                 : $message
        feud_title_snapshot     : ($feud.title|first_notnull:"")|trim
        feud_slug_snapshot      : ($feud.slug|first_notnull:"")|trim
        status                  : "replied"
        flagged_for_admin       : $flagged_for_admin
        parent_comment_id       : $input.parent_comment_id
        root_comment_id         : $root_id
        depth                   : $depth
        author_type             : "host"
        author_user_id          : $auth.id
        media_type              : $has_image ? "image" : ($has_gif ? "gif" : null)
        media_image             : $input.media_image
        media_url               : $has_gif ? $gif_url : null
        media_width             : $input.media_width
        media_height            : $input.media_height
        like_count              : 0
        reply_count             : 0
        is_deleted              : false
      }
    } as $comment
  
    conditional {
      if ($parent != null) {
        db.query feud_comment {
          where = $db.feud_comment.parent_comment_id == $parent.id && $db.feud_comment.is_deleted == false
          return = {type: "count"}
        } as $reply_total
      
        // Answering a player's comment clears it from the host's unanswered count.
        var $parent_status {
          value = $parent.status
        }
      
        conditional {
          if (($parent.author_type|first_notnull:"player") == "player") {
            var.update $parent_status {
              value = "replied"
            }
          }
        }
      
        db.edit feud_comment {
          field_name = "id"
          field_value = $parent.id
          data = {reply_count: $reply_total, status: $parent_status}
        } as $updated_parent
      }
    }
  
    function.run "comments/public_shape" {
      input = {comment: $comment}
    } as $shaped
  }

  response = $shaped
  guid = "VpRMqM82MYm2UbGq4hZ3gI1vYCY"
}