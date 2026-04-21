// Get referral (retry grant) record
query "retry_grants/{retry_grants_id}" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int retry_grants_id? filters=min:1
  }

  stack {
    db.get referral {
      field_name = "id"
      field_value = $input.retry_grants_id
    } as $retry_grants
  
    precondition ($retry_grants != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $retry_grants
  guid = "63cjA9jB3pHH0mE9B5SewLLcPVM"
}