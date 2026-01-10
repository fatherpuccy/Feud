// Record a visit to a feud (unauthenticated allowed)
function "feud/track_visit" {
  input {
    int feud_id filters=min:1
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
  
    db.add feud_visit {
      data = {feud_id: $feud.id, user_id: $auth.id}
    } as $visit
  }

  response = $visit
}