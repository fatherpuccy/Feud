// Post a comment or a reply in the threaded comment section as a registered player.
query "feud/{feud_id}/thread/post" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token? filters=trim
    text message? filters=trim|max:2000
  
    // Comment being replied to; empty for a new top-level comment.
    int parent_comment_id?
  
    // Either an uploaded picture or a Giphy GIF, never both.
    image? media_image?
  
    text gif_url? filters=trim
    int media_width?
    int media_height?
  
    // Set when the player replies to an answer from the Feud team, so the reply
    // reaches the admin panel even without "@feud" in it.
    bool to_admin?
  
    // Honeypot: hidden field — must be empty. Bots that fill it are silently rejected.
    text website? filters=trim
  }

  stack {
    precondition (($input.website|first_notnull:""|strlen) == 0) {
      error_type = "inputerror"
      error = "Invalid submission."
    }
  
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
        key           : "thread_post_burst:" ~ $player.id
        max_requests  : 1
        window_seconds: 5
      }
    } as $burst_check
  
    function.run "utils/rate_limit_check" {
      input = {
        key           : "thread_post_hour:" ~ $player.id
        max_requests  : 30
        window_seconds: 3600
      }
    } as $hour_check
  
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
  
    // Players can direct a comment at platform moderators by typing "@feud"
    // (any case) anywhere in it — same rule as the original Ask the Host — or
    // by replying to an answer from the Feud team.
    // Kept as one bare filter chain per statement, the same form the original
    // Ask the Host endpoint uses: written as a single `contains:"@feud" || ...`
    // line, it never flagged a single comment posted here.
    var $flagged_for_admin {
      value = $message|to_lower|contains:"@feud"
    }
  
    var $to_admin {
      value = $input.to_admin|first_notnull:false
    }
  
    conditional {
      if ($to_admin) {
        var.update $flagged_for_admin {
          value = true
        }
      }
    }
  
    db.add feud_comment {
      data = {
        feud_id                 : $feud.id
        host_user_id            : $feud.user_id
        feud_player_id          : $player.id
        player_username_snapshot: ($player.username|first_notnull:"player")|trim
        message                 : $message
        feud_title_snapshot     : ($feud.title|first_notnull:"")|trim
        feud_slug_snapshot      : ($feud.slug|first_notnull:"")|trim
        status                  : "open"
        flagged_for_admin       : $flagged_for_admin
        parent_comment_id       : $input.parent_comment_id
        root_comment_id         : $root_id
        depth                   : $depth
        author_type             : "player"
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
      
        db.edit feud_comment {
          field_name = "id"
          field_value = $parent.id
          data = {reply_count: $reply_total}
        } as $updated_parent
      }
    }
  
    function.run "comments/public_shape" {
      input = {comment: $comment}
    } as $shaped
  }

  response = $shaped
  guid = "esA9Rm69AsYiA8MJKBJ9TYDEbTk"
}