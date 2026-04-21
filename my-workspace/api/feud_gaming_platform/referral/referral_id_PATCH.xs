// Edit referral record
query "referral/{referral_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int referral_id? filters=min:1
    dblink {
      table = "referral"
    }
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    db.patch referral {
      field_name = "id"
      field_value = $input.referral_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $referral
  }

  response = $referral
  guid = "yctBfClHUQu8L0MO-Q4NeEXhYP4"
}