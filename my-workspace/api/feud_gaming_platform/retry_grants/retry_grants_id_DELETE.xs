// Delete referral (retry grant) record.
query "retry_grants/{retry_grants_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int retry_grants_id? filters=min:1
  }

  stack {
    db.del referral {
      field_name = "id"
      field_value = $input.retry_grants_id
    }
  }

  response = null
  guid = "SrpGk4eCDAXwiRHJDh3d1ox47Bw"
}