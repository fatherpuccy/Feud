// Record a visit to a feud (unauthenticated allowed)
function "feud/track_visit" {
  input {
    int feud_id filters=min:1
    text session_id? filters=trim
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    var $session_key {
      value = $input.session_id
    }
  
    var $existing_visit {
      value = null
    }
  
    conditional {
      if ($session_key != null) {
        db.query feud_visit {
          where = $db.feud_visit.feud_id == $feud.id && $db.feud_visit.session_id == $session_key
          return = {type: "single"}
        } as $existing
      
        conditional {
          if ($existing != null) {
            var.update $existing_visit {
              value = $existing
            }
          }
        }
      }
    }
  
    conditional {
      if ($existing_visit == null) {
        db.add feud_visit {
          data = {feud_id: $feud.id, session_id: $session_key}
        } as $visit
      
        var.update $existing_visit {
          value = $visit
        }
      }
    }
  }

  response = $existing_visit
}