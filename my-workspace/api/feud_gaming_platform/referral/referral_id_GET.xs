// Get referral record
query "referral/{referral_id}" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int referral_id? filters=min:1
  }

  stack {
    db.get referral {
      field_name = "id"
      field_value = $input.referral_id
    } as $referral
  
    precondition ($referral != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $referral
  guid = "ohXOw7cbnfnuh98BelAenchR0EM"
}