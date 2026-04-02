// Create a new public Ask the Host comment as a registered feud player.
query "feud/{feud_id}/player/{player_id}/comments" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text message filters=trim|min:1
  
    // Honeypot: hidden field — must be empty. Bots that fill it are silently rejected.
    text website? filters=trim
  }

  stack {
    // Honeypot check — bots that fill this hidden field are rejected
    precondition (($input.website|first_notnull:""|strlen) == 0) {
      error_type = "inputerror"
      error = "Invalid submission."
    }
  
    // Rate limit: 2 comments per player per feud per minute
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:comment:" ~ ($input.feud_id|to_text) ~ ":" ~ ($input.player_id|to_text)
        max_requests  : 2
        window_seconds: 60
      }
    } as $__
  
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
      error = "Comments are only available for active feuds"
    }
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.id == $input.player_id
      return = {type: "single"}
    } as $player
  
    precondition ($player != null) {
      error_type = "notfound"
      error = "Player not found"
    }
  
    var $host_user_id {
      value = $feud.user_id
    }
  
    db.add feud_comment {
      data = {
        feud_id                 : $feud.id
        host_user_id            : $host_user_id
        feud_player_id          : $player.id
        player_username_snapshot: ($player.username|first_notnull:"player")|trim
        message                 : $input.message
        feud_title_snapshot     : ($feud.title|first_notnull:"")|trim
        feud_slug_snapshot      : ($feud.slug|first_notnull:"")|trim
        status                  : "open"
      }
    } as $comment
  }

  response = $comment
}