// Post a player follow-up message after the host has replied to their comment.
// Only the original player who created the comment may post a follow-up.
// Each comment may have at most one follow-up from the player.
query "feud/{feud_id}/comments/{comment_id}/followup" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int comment_id filters=min:1
    int player_id filters=min:1
    text message filters=trim|min:1
  
    // Honeypot: must be empty
    text website? filters=trim
  }

  stack {
    // Honeypot check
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
      error = "Comments are only available for active feuds"
    }
  
    // Verify the player belongs to this feud
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.id == $input.player_id
      return = {type: "single"}
    } as $player
  
    precondition ($player != null) {
      error_type = "notfound"
      error = "Player not found"
    }
  
    // Load the parent comment
    db.query feud_comment {
      where = $db.feud_comment.id == $input.comment_id && $db.feud_comment.feud_id == $input.feud_id
      return = {type: "single"}
    } as $comment
  
    precondition ($comment != null) {
      error_type = "notfound"
      error = "Comment not found"
    }
  
    // Only the original commenter may follow up
    precondition ($comment.feud_player_id == $player.id) {
      error_type = "accessdenied"
      error = "Only the original commenter can follow up on this comment"
    }
  
    // Host must have replied before a follow-up is allowed
    precondition (($comment.host_reply_message|first_notnull:""|strlen) > 0) {
      error_type = "accessdenied"
      error = "You can only follow up after the host has replied"
    }
  
    // One follow-up per comment per player
    db.query feud_comment_followup {
      where = $db.feud_comment_followup.feud_comment_id == $comment.id && $db.feud_comment_followup.feud_player_id == $player.id
      return = {type: "count"}
    } as $existing_count
  
    precondition ($existing_count == 0) {
      error_type = "accessdenied"
      error = "You have already submitted a follow-up for this comment"
    }
  
    db.add feud_comment_followup {
      data = {
        feud_comment_id         : $comment.id
        feud_id                 : $feud.id
        feud_player_id          : $player.id
        player_username_snapshot: ($player.username|first_notnull:"player")|trim
        message                 : $input.message
        read_by_host            : false
      }
    } as $followup
  }

  response = $followup
  guid = "CL_Bt0KCK0ivZoL1C9fSJhSfs3g"
}