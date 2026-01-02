// Create a pending entry for a user to join an active feud
function "feud/join_feud" {
  input {
    // Feud id to join
    int feud_id
  
    // User id of the entrant
    int user_id
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $input.user_id
    } as $user
  
    precondition ($user != null) {
      error_type = "inputerror"
      error = "User not found"
    }
  
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    precondition ($feud.status == "active") {
      error_type = "inputerror"
      error = "Feud is not active"
    }
  
    precondition ($feud.seller_user_id != $input.user_id) {
      error_type = "inputerror"
      error = "Seller cannot join their own feud"
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $feud.end_time|to_ms
    }
  
    precondition ($end_ms == null || $now_ms <= $end_ms) {
      error_type = "inputerror"
      error = "Feud has ended"
    }
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.user_id == $input.user_id
      return = {type: "list"}
    } as $entries
  
    precondition (($entries|count) == 0) {
      error_type = "inputerror"
      error = "User already joined this feud"
    }
  
    db.add feud_entry {
      data = {
        feud_id: $input.feud_id
        user_id: $input.user_id
        status : "pending_payment"
      }
    } as $entry
  }

  response = $entry
}