// Permanently delete a feud listing (owner only)
query "feud/{feud_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int feud_id? filters=min:1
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
  
    precondition ($feud.user_id == $auth.id) {
      error_type = "inputerror"
      error = "Not authorized to delete this feud"
    }
  
    db.del feud {
      field_name = "id"
      field_value = $input.feud_id
    }
  }

  response = null
  guid = "t3mU76eKKUnmg_m9pmf-lRHGSc4"
}