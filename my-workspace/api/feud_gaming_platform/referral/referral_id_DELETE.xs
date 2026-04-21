// Delete referral record.
query "referral/{referral_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int referral_id? filters=min:1
  }

  stack {
    db.del referral {
      field_name = "id"
      field_value = $input.referral_id
    }
  }

  response = null
  guid = "56OBZsBEdSAobQs8vBA7-yQuKmQ"
}